import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def update_traffic_schema():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        print("Updating traffic_incidents.geom to support LineStrings...")
        await conn.execute("ALTER TABLE public.traffic_incidents ALTER COLUMN geom TYPE GEOMETRY(GEOMETRY, 4326);")
        print("Schema successfully updated.")
    except Exception as e:
        print(f"Update Failed: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(update_traffic_schema())
