import asyncio
import asyncpg
import os
from dotenv import load_dotenv

async def check_upi_columns():
    load_dotenv()
    dsn = os.getenv("DATABASE_URL")
    conn = await asyncpg.connect(dsn)
    try:
        columns = await conn.fetch("SELECT column_name FROM information_schema.columns WHERE table_name = 'upi_spending'")
        print([row['column_name'] for row in columns])
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(check_upi_columns())
