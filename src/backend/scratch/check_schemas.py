import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def check_schemas():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    tables = ['points_of_interest', 'freight_nodes', 'ev_infrastructure', 'power_infrastructure', 'domain_score_cache']
    for table in tables:
        print(f"--- {table} ---")
        try:
            res = await conn.fetch(f"SELECT column_name, data_type, is_nullable FROM information_schema.columns WHERE table_name = '{table}'")
            for r in res:
                print(f"{r['column_name']} ({r['data_type']}) - Nullable: {r['is_nullable']}")
            
            # Constraints check
            cons = await conn.fetch(f"SELECT conname, pg_get_constraintdef(oid) FROM pg_constraint WHERE conrelid = '{table}'::regclass")
            for c in cons:
                print(f"Constraint: {c['conname']} -> {c['pg_get_constraintdef']}")
        except Exception as e:
            print(f"Error checking {table}: {e}")
    await conn.close()

if __name__ == "__main__":
    asyncio.run(check_schemas())
