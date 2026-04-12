import h3
import asyncio
import asyncpg
import os
from shapely.geometry import Polygon
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

# Ahmedabad / Gandhinagar Bounding Box
# [min_lon, min_lat, max_lon, max_lat]
BBOX = [72.3, 22.8, 72.8, 23.4]

async def generate_h3_grid():
    print(f"Generating H3 grid (Resolution 8) for BBox: {BBOX}")
    
    # 1. Create a polygon for our search area
    # 2. Fill the polygon with H3 hexes
    # coordinates for h3.polygon_to_cells: [[lng, lat], [lng, lat], ...]
    coords = [
        (BBOX[1], BBOX[0]),
        (BBOX[1], BBOX[2]),
        (BBOX[3], BBOX[2]),
        (BBOX[3], BBOX[0]),
        (BBOX[1], BBOX[0]),
    ]
    # For h3-py v4
    try:
        poly = h3.LatLngPoly(coords)
        hexes = h3.polygon_to_cells(poly, 8)
    except:
        # Fallback for older versions
        hexes = h3.polyfill({"type": "Polygon", "coordinates": [[ [c[1], c[0]] for c in coords ]]}, 8)
    
    print(f"Generated {len(hexes)} hexes.")

    conn = await asyncpg.connect(DB_URL)
    try:
        # Clear existing if any (clean start for target cities)
        # await conn.execute("DELETE FROM h3_hex_cache")
        
        batch_data = []
        for h in hexes:
            lat, lng = h3.cell_to_latlng(h)
            city = "Gandhinagar" if lat >= 23.17 else "Ahmedabad"
            # h3_index, center_geom, resolution, city
            batch_data.append((
                h,
                f"POINT({lng} {lat})",
                8,
                city
            ))

        # 3. Bulk Insert
        await conn.executemany(
            """
            INSERT INTO h3_hex_cache (h3_index, center_geom, resolution, city)
            VALUES ($1, ST_GeomFromText($2, 4326), $3, $4)
            ON CONFLICT (h3_index) DO NOTHING
            """,
            batch_data
        )
        print(f"Successfully ingested {len(batch_data)} hexagons into h3_hex_cache.")

    except Exception as e:
        print(f"H3 Ingestion Error: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(generate_h3_grid())
