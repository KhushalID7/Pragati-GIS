import os
import rasterio
import numpy as np
import asyncio
import logging
from typing import List, Dict, Any
from datetime import date
from pipeline.loader import insert_many, close_pool, get_pool

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')

def get_gujarat_bounds():
    """Gujarat Bounding Box (Approx)"""
    return {
        "min_lon": 68.0,
        "max_lon": 75.0,
        "min_lat": 20.0,
        "max_lat": 25.0
    }

async def patch_db_schema():
    """Ensure renewable_resources has geom_point for high-res sampling."""
    pool = await get_pool()
    async with pool.acquire() as conn:
        logging.info("Patching renewable_resources schema...")
        await conn.execute("ALTER TABLE renewable_resources ADD COLUMN IF NOT EXISTS geom_point geometry(Point, 4326);")

async def process_wind_rasters():
    wind_file = "raw_data/IND_wind-speed_100m.tif"
    power_file = "raw_data/IND_power-density_100m.tif"
    
    if not os.path.exists(wind_file):
        logging.error(f"Wind TIF not found: {wind_file}")
        return []
        
    bounds = get_gujarat_bounds()
    results = []
    
    with rasterio.open(wind_file) as wind_src, rasterio.open(power_file) as power_src:
        # User requested high resolution. 
        # Native is 0.0025. We sample at 0.005 (~500m) to keep DB manageable.
        step = 0.005 
        lons = np.arange(bounds["min_lon"], bounds["max_lon"], step)
        lats = np.arange(bounds["min_lat"], bounds["max_lat"], step)
        
        logging.info(f"Sampling Gujarat at {step} deg resolution... (~{len(lons)*len(lats)} points)")
        
        count = 0
        for lon in lons:
            for lat in lats:
                # Sample the rasters
                try:
                    wind_val = list(wind_src.sample([(lon, lat)]))[0][0]
                except IndexError:
                    continue
                
                # Skip nodata or zero wind
                if np.isnan(wind_val) or wind_val <= 0:
                    continue
                
                # We use geom_point for the high-res samples
                res = {
                    "resource_type": "wind_100m",
                    "geom_point": (float(lon), float(lat)),
                    "wind_speed_ms": float(wind_val),
                    "source_name": "global_wind_atlas",
                    "data_vintage": date(2024, 1, 1)
                }
                results.append(res)
                count += 1
                
                # Batch ingestion (smaller batches for spatial data)
                if len(results) >= 1000:
                    # Map geom_point to geom if the loader expects 'geom'
                    # But we specifically update loader.py to handle 'geom_point' too or just rename it.
                    # I'll update loader.py to handle ANY column named *geom* or *point*
                    await insert_many("renewable_resources", results)
                    results = []
                    logging.info(f"Progress: {count} points ingested...")

        if results:
            await insert_many("renewable_resources", results)
            
    return count

async def main():
    try:
        await patch_db_schema()
        logging.info("Starting High-Res Raster Processing for Gujarat...")
        total = await process_wind_rasters()
        logging.info(f"Completed! Total points ingested: {total}")
    finally:
        await close_pool()

if __name__ == "__main__":
    asyncio.run(main())
