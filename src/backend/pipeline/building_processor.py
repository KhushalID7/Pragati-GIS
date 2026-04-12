import pandas as pd
import asyncpg
import asyncio
import os
import sys
import json
from shapely import wkt
from shapely.geometry import box
import h3
from dotenv import load_dotenv

# Load env variables
load_dotenv()

DB_URL = os.getenv("DATABASE_URL")
CSV_PATH = r"e:\CODES\Pragati GIS\src\backend\raw_data\395_buildings.csv"

# Bounding Box for Ahmedabad and Gandhinagar
# [min_lon, min_lat, max_lon, max_lat]
BBOX = [72.3, 22.8, 72.8, 23.4]
AHM_GANDHI_BOX = box(*BBOX)

async def ingest_buildings():
    print(f"Starting ingestion from {CSV_PATH}")
    
    conn = await asyncpg.connect(DB_URL)
    
    # 1. Clean existing data for the target region if needed
    # (Optional: Delete existing if you want a fresh start for these cities)
    # await conn.execute("DELETE FROM building_footprints WHERE city IN ('Ahmedabad', 'Gandhinagar')")

    # 1. Start from current DB count
    row = await conn.fetchrow("SELECT count(*) FROM building_footprints")
    total_ingested = row['count']
    print(f"Resuming ingestion. Current DB count: {total_ingested}")

    chunk_size = 100000
    rows_processed = 0
    
    # Using pandas chunked reading to handle 80GB safely
    try:
        for chunk in pd.read_csv(CSV_PATH, chunksize=chunk_size):
            rows_processed += len(chunk)
            
            # Progress log for transparency (every 1M rows)
            if rows_processed % 1000000 == 0:
                print(f"Scanned {rows_processed / 1000000:.1f}M rows of 80GB file...")

            # 1. Heuristic Skip (Ahmedabad is at ~72.5E)
            # If the max longitude in this chunk is < 72.0, skip the whole chunk
            if chunk['longitude'].max() < 72.0:
                continue

            # 2. Coordinate Filter (Detailed)
            mask = (chunk['longitude'] >= BBOX[0]) & (chunk['longitude'] <= BBOX[2]) & \
                   (chunk['latitude'] >= BBOX[1]) & (chunk['latitude'] <= BBOX[3])
            
            filtered = chunk[mask].copy()
            if filtered.empty:
                continue
            
            # 3. Confidence Filter
            filtered = filtered[filtered['confidence'] > 0.6]
            
            # Prepare for bulk insert
            batch_data = []
            for _, row in filtered.iterrows():
                try:
                    city = "Gandhinagar" if row['latitude'] >= 23.17 else "Ahmedabad"
                    h3_idx = h3.latlng_to_cell(row['latitude'], row['longitude'], 9)
                    h3_int = int(h3_idx, 16)
                    
                    batch_data.append((
                        row['geometry'],
                        row['area_in_meters'],
                        row['confidence'],
                        h3_int,
                        city,
                        row['full_plus_code']
                    ))
                except Exception as e:
                    continue

            if batch_data:
                # 4. Bulk Insert (IDEMPOTENT via ON CONFLICT)
                await conn.executemany(
                    """
                    INSERT INTO building_footprints (geom, area_m2, confidence, h3_index_r9, city, full_plus_code)
                    VALUES (ST_GeomFromText($1, 4326), $2, $3, $4, $5, $6)
                    ON CONFLICT (full_plus_code) DO NOTHING
                    """,
                    batch_data
                )
                
                # Update total count from DB or increments
                row = await conn.fetchrow("SELECT count(*) FROM building_footprints")
                total_ingested = row['count']
                print(f"Total Unique Buildings in DB: {total_ingested}...")
                
                if total_ingested >= 350000:
                    print(f"Reached target of {total_ingested} buildings. Optimization complete.")
                    break

    except Exception as e:
        print(f"Error during processing: {e}")
    finally:
        await conn.close()
        print(f"Final Total: {total_ingested} buildings ingested.")

if __name__ == "__main__":
    asyncio.run(ingest_buildings())
