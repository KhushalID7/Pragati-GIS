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

        # Create saved_research
        logger.info("Ensuring saved_research table exists...")
        await conn.execute('''
            CREATE TABLE IF NOT EXISTS saved_research (
                id                uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
                user_id           uuid            NOT NULL, -- REFERENCES auth.users(id) ON DELETE CASCADE handled by Supabase schema conventionally
                domain            text            NOT NULL,
                latitude          numeric(12,8)   NOT NULL,
                longitude         numeric(12,8)   NOT NULL,
                composite_score   numeric(5,2)    NOT NULL,
                analysis_data     jsonb           NOT NULL,
                catchment_data    jsonb           DEFAULT '[]'::jsonb,
                created_at        timestamptz     DEFAULT now()
            );
        ''')
        
        await conn.execute('CREATE INDEX IF NOT EXISTS idx_saved_research_user ON saved_research (user_id, created_at DESC);')
        
        # Enable RLS (Requires Superuser or owner, often works via asyncpg if connected as postgres)
        await conn.execute('ALTER TABLE saved_research ENABLE ROW LEVEL SECURITY;')
        await conn.execute('''
            DO $$ 
            BEGIN
                IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can only see their own saved research') THEN
                    CREATE POLICY "Users can only see their own saved research" ON saved_research FOR SELECT TO authenticated USING (user_id = auth.uid());
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can only insert their own saved research') THEN
                    CREATE POLICY "Users can only insert their own saved research" ON saved_research FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
                END IF;
                IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Users can only delete their own saved research') THEN
                    CREATE POLICY "Users can only delete their own saved research" ON saved_research FOR DELETE TO authenticated USING (user_id = auth.uid());
                END IF;
            END $$;
        ''')

        logger.info("Migration complete.")
        await conn.close()
    except Exception as e:
        logger.error(f"Migration failed: {e}")

if __name__ == "__main__":
    asyncio.run(migrate())
