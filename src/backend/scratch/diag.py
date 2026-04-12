import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    try:
        conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
        h3 = await conn.fetch("SELECT city, count(*) FROM h3_hex_cache GROUP BY city")
        poi = await conn.fetch("SELECT city, count(*) FROM points_of_interest GROUP BY city")
        print(f"H3: {h3}")
        print(f"POI: {poi}")
        await conn.close()
    except Exception as e:
        print(f"Error: {e}")

if __name__ == "__main__":
    asyncio.run(run())
