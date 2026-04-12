import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def run():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        r = await conn.fetch("SELECT composite_score, count(*) FROM h3_hex_cache GROUP BY composite_score")
        print("--- H3_HEX_CACHE Score Distribution ---")
        for row in r:
            print(f"Score: {row['composite_score']} | Count: {row['count']}")
        
        # Check domain_score_cache too
        r2 = await conn.fetch("SELECT domain, count(*) FROM domain_score_cache GROUP BY domain")
        print("\n--- Domain Score Cache ---")
        for row in r2:
            print(f"Domain: {row['domain']} | Count: {row['count']}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(run())
