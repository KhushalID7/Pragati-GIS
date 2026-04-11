import asyncio
import asyncpg
import os
import logging
from dotenv import load_dotenv

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

async def migrate():
    load_dotenv()
    url = os.getenv('DATABASE_URL')
    if not url:
        logger.error("DATABASE_URL not found in .env")
        return

    logger.info("Connecting to database...")
    try:
        conn = await asyncpg.connect(url)
        
        # Create weather_observations
        logger.info("Ensuring weather_observations table exists...")
        await conn.execute('''
            CREATE TABLE IF NOT EXISTS weather_observations (
                id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
                city              text          NOT NULL,
                observation_time  timestamptz   NOT NULL,
                wind_speed_ms     numeric(5,2),
                wind_deg          integer,
                temperature_k     numeric(6,2),
                humidity_pct      integer,
                source_name       text          DEFAULT 'openweather',
                ingested_at       timestamptz   DEFAULT now()
            );
        ''')

        # Add index for efficient scoring
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_weather_city_time ON weather_observations (city, observation_time DESC);')
        
        logger.info("Migration complete.")
        await conn.close()
    except Exception as e:
        logger.error(f"Migration failed: {e}")

if __name__ == "__main__":
    asyncio.run(migrate())
