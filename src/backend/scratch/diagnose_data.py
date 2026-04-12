import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def diagnose():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    
    print("--- Table Counts by City ---")
    tables = ["h3_hex_cache", "points_of_interest", "building_footprints", "power_infrastructure", "ev_infrastructure"]
    
    for table in tables:
        try:
            # Check if city column exists
            cols = await conn.fetch(f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table}' AND column_name = 'city'")
            if cols:
                counts = await conn.fetch(f"SELECT city, count(*) FROM {table} GROUP BY city")
                print(f"{table}: {dict(counts)}")
            else:
                total = await conn.fetchval(f"SELECT count(*) FROM {table}")
                print(f"{table}: Total {total} (No city column)")
        except Exception as e:
            print(f"Error checking {table}: {e}")

    # Check a specific Ahmedabad point
    # Sarkhej, Ahmedabad: 22.98, 72.50
    p_lat, p_lng = 22.98, 72.50
    
    nearest_h3 = await conn.fetchrow("""
        SELECT h3_index, city, ST_Distance(center_geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography) as dist_m
        FROM h3_hex_cache 
        ORDER BY center_geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326) 
        LIMIT 1
    """, p_lng, p_lat)
    print(f"\nNearest H3 to Sarkhej ({p_lat}, {p_lng}): {dict(nearest_h3) if nearest_h3 else 'None'}")

    poi_count = await conn.fetchval("""
        SELECT count(*) FROM points_of_interest 
        WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 2000)
    """, p_lng, p_lat)
    print(f"POIs within 2km of Sarkhej: {poi_count}")

    await conn.close()

if __name__ == "__main__":
    asyncio.run(diagnose())
