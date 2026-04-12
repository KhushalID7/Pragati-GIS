import asyncio
import asyncpg
import os
from dotenv import load_dotenv

async def check_pgvector():
    load_dotenv()
    dsn = os.getenv("DATABASE_URL")
    try:
        conn = await asyncpg.connect(dsn)
        try:
            val = await conn.fetchval("SELECT count(*) FROM pg_extension WHERE extname = 'vector'")
            print(f"pgvector extension exists: {val > 0}")
        except Exception as e:
            print(f"Error checking extension: {e}")
        finally:
            await conn.close()
    except Exception as e:
        print(f"Connection failed: {e}")

if __name__ == "__main__":
    asyncio.run(check_pgvector())
