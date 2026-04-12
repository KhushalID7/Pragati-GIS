import asyncio
import asyncpg
import os
from app.services.traffic_service import traffic_service
from app.services.planet_service import planet_service
from dotenv import load_dotenv

load_dotenv()

async def sync_live_data():
    # Use pooler for Supabase
    conn_url = os.getenv("DATABASE_URL")
    pool = await asyncpg.create_pool(conn_url)
    
    print("--- Starting Live Data Sync ---")
    
    # Ahmedabad / Gandhinagar Bounding Box
    min_lat, min_lon, max_lat, max_lon = 22.8, 72.3, 23.4, 72.8
    
    # 1. Sync Traffic from TomTom
    try:
        print(f"Fetching traffic incidents for [{min_lat}, {min_lon}, {max_lat}, {max_lon}]...")
        incidents = await traffic_service.fetch_incidents(min_lat, min_lon, max_lat, max_lon)
        print(f"Found {len(incidents)} traffic incidents.")
        await traffic_service.sync_incidents_to_db(pool, incidents)
        print("Traffic sync complete.")
    except Exception as e:
        print(f"Traffic sync failed: {e}")
    
    # 2. Sync Satellite Assets from Planet
    try:
        print("Fetching satellite analytics collections from Planet...")
        collections = await planet_service.fetch_available_analytics()
        print(f"Found {len(collections)} collections.")
        await planet_service.sync_catalog_to_db(pool, collections)
        print("Planet sync complete.")
    except Exception as e:
        print(f"Planet sync failed: {e}")
    
    await pool.close()
    print("--- Live Data Sync Finished ---")

if __name__ == "__main__":
    asyncio.run(sync_live_data())
