import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def update_schema():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        print("Adding plus_code column and unique constraint...")
        await conn.execute("ALTER TABLE public.building_footprints ADD COLUMN IF NOT EXISTS full_plus_code VARCHAR(20);")
        await conn.execute("CREATE UNIQUE INDEX IF NOT EXISTS idx_buildings_plus_code ON public.building_footprints (full_plus_code);")
        print("Schema successfully updated for idempotency.")
    except Exception as e:
        print(f"Update Failed: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(update_schema())
