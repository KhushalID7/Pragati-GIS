import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        tables = await conn.fetch("SELECT table_name FROM information_schema.tables WHERE table_schema = 'public'")
        print("--- Public Tables ---")
        for t in tables:
            print(t['table_name'])
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run())
