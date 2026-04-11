-- Align schema with current pipeline payloads
-- Safe to run multiple times.

-- 1) Weather ingestion target table (used by pipeline.run_all)
CREATE TABLE IF NOT EXISTS weather_observations (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  city              text NOT NULL,
  observation_time  timestamptz NOT NULL,
  wind_speed_ms     numeric(5,2),
  wind_deg          integer,
  temperature_k     numeric(6,2),
  humidity_pct      integer,
  source_name       text DEFAULT 'openweather',
  ingested_at       timestamptz DEFAULT now()
);

COMMENT ON TABLE weather_observations IS
  'Current weather observations (wind, temperature, humidity) from OpenWeather API. Used for Renewable Energy wind scoring and Retail climate impact.';

-- Helpful query indexes for recent weather lookups
CREATE INDEX IF NOT EXISTS idx_weather_city_time
  ON weather_observations (city, observation_time DESC);

CREATE INDEX IF NOT EXISTS idx_weather_ingested_at
  ON weather_observations (ingested_at DESC);


-- 2) UPI: current pipeline provides centroid points, while original table expects polygon boundaries.
-- Keep existing polygon geom for future full pincode boundaries, and add centroid_geom for current ingestion.
DO $$
DECLARE
  current_geom_type text;
BEGIN
  SELECT type
  INTO current_geom_type
  FROM geometry_columns
  WHERE f_table_schema = 'public'
    AND f_table_name = 'upi_spending'
    AND f_geometry_column = 'geom';

  -- Allow both Polygon and Point payloads in geom during transition.
  IF current_geom_type = 'POLYGON' THEN
    EXECUTE 'ALTER TABLE upi_spending ALTER COLUMN geom TYPE geometry(Geometry, 4326) USING geom::geometry';
  END IF;
END $$;

ALTER TABLE upi_spending
  ADD COLUMN IF NOT EXISTS centroid_geom geometry(Point, 4326);

COMMENT ON COLUMN upi_spending.centroid_geom IS
  'Centroid point geometry from current Data.gov UPI feed. Keep geom (Polygon) for future pincode boundary ingestion.';

COMMENT ON COLUMN upi_spending.geom IS
  'Transition column accepting Geometry (Point/Polygon). Prefer Polygon boundary when available; otherwise use centroid point.';

-- Optional: backfill centroid from existing polygon where possible
UPDATE upi_spending
SET centroid_geom = ST_Centroid(geom)::geometry(Point, 4326)
WHERE centroid_geom IS NULL
  AND geom IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_upi_centroid_geom
  ON upi_spending USING GIST (centroid_geom);
