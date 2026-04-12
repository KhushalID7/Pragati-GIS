import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        # Check indexes
        indexes = await conn.fetch("""
            SELECT tablename, indexname, indexdef 
            FROM pg_indexes 
            WHERE tablename IN ('building_footprints', 'points_of_interest', 'h3_hex_cache', 'ev_infrastructure')
        """)
        print("--- INDEXES ---")
        for idx in indexes:
            print(f"{idx['tablename']}: {idx['indexname']} | {idx['indexdef']}")
            
        # Check row counts
        counts = await conn.fetch("""
            SELECT 'buildings' as t, count(*) FROM building_footprints
            UNION ALL SELECT 'poi', count(*) FROM points_of_interest
            UNION ALL SELECT 'h3', count(*) FROM h3_hex_cache
        """)
        print("\n--- ROW COUNTS ---")
        for c in counts:
            print(f"{c['?column?']}: {c['count']}")

    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run())
