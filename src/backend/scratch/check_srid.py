import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        count = await conn.fetchval("SELECT count(*) FROM spatial_ref_sys WHERE srid = 4326")
        print(f"COUNT_4326: {count}")
    except Exception as e:
        print(f"Error checking SRID: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run())
