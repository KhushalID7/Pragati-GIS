import asyncio
import asyncpg
import os
import sys
from dotenv import load_dotenv

# Add src/backend to path to import app
sys.path.append(os.getcwd())

from app.services.intelligence_service import IntelligenceService

load_dotenv()

async def verify():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    
    # Sharkhej, Ahmedabad (Lat: 22.98, Lng: 72.50)
    print("--- Testing Ahmedabad Detection ---")
    res = await IntelligenceService.get_site_score(conn, 22.98 , 72.50 , "retail")
    print(f"Result for Ahmedabad Point: {res['location_context']['city']} (Score: {res['composite_score']})")
    
    # Check Pillars
    for pk, pv in res['pillars'].items():
        print(f"  Pillar {pk}: {pv['score']}% - {pv['reason']}")

    await conn.close()

if __name__ == "__main__":
    asyncio.run(verify())
