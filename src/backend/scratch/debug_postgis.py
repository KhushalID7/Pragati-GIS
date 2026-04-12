import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        exts = await conn.fetch("SELECT extname FROM pg_extension")
        print(f"Extensions: {[r['extname'] for r in exts]}")
        
        path = await conn.fetchval("SHOW search_path")
        print(f"Current search_path: {path}")

        # Try to find the spatial_ref_sys table
        table_schema = await conn.fetchval("""
            SELECT table_schema 
            FROM information_schema.tables 
            WHERE table_name = 'spatial_ref_sys' 
            LIMIT 1
        """)
        print(f"spatial_ref_sys exists in schema: {table_schema}")
        
        # Test a simple query without SRID first
        ver = await conn.fetchval("SELECT postgis_version()")
        print(f"PostGIS Version: {ver}")

    except Exception as e:
        print(f"Error: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run())
