import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run_migration():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        migration_path = r"e:\CODES\Pragati GIS\src\database\migrations\015_high_fidelity_enrichment.sql"
        print(f"Reading migration from {migration_path}")
        with open(migration_path, "r") as f:
            sql = f.read()
        
        print("Executing migration...")
        await conn.execute(sql)
        print("Successfully applied 015_high_fidelity_enrichment.sql")
    except Exception as e:
        print(f"Migration Failed: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run_migration())
