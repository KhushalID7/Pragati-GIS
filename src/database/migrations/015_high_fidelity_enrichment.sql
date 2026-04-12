-- 015: High-Fidelity Data Enrichment Migration (Clean Start)

-- Drop existing tables to ensure a fresh schema for enrichment
DROP TABLE IF EXISTS public.building_footprints CASCADE;
DROP TABLE IF EXISTS public.traffic_incidents CASCADE;
DROP TABLE IF EXISTS public.satellite_catalog CASCADE;

-- 1. Building Footprints (Google Open Buildings)
CREATE TABLE public.building_footprints (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    geom GEOMETRY(GEOMETRY, 4326) NOT NULL,
    area_m2 NUMERIC,
    confidence NUMERIC CHECK (confidence >= 0 AND confidence <= 1),
    h3_index_r9 BIGINT, -- Pre-computed H3 for fast spatial joins
    city VARCHAR(50), -- Ahmedabad or Gandhinagar
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Traffic Incidents (TomTom Live)
CREATE TABLE public.traffic_incidents (
    incident_id VARCHAR(100) PRIMARY KEY,
    type VARCHAR(50), 
    magnitude INTEGER, 
    delay_seconds INTEGER,
    geom GEOMETRY(POINT, 4326) NOT NULL,
    street_name TEXT,
    description TEXT,
    last_updated TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE
);

-- 3. Satellite Imagery Catalog (Planet Insights)
CREATE TABLE public.satellite_catalog (
    item_id VARCHAR(100) PRIMARY KEY,
    collection_id VARCHAR(50),
    acquired_at TIMESTAMP WITH TIME ZONE,
    cloud_cover NUMERIC,
    geom GEOMETRY(POLYGON, 4326),
    thumbnail_url TEXT,
    source VARCHAR(50) DEFAULT 'planet'
);

-- 4. Spatial Indexes
CREATE INDEX idx_buildings_geom ON public.building_footprints USING GIST (geom);
CREATE INDEX idx_buildings_h3 ON public.building_footprints (h3_index_r9);
CREATE INDEX idx_traffic_geom ON public.traffic_incidents USING GIST (geom);
CREATE INDEX idx_satellite_geom ON public.satellite_catalog USING GIST (geom);

-- 5. Comments for Documentation
COMMENT ON TABLE public.building_footprints IS 'High-density building polygons for urban analysis and solar capacity estimates.';
COMMENT ON TABLE public.traffic_incidents IS 'Real-time traffic events for logistics and site accessibility analysis.';
COMMENT ON TABLE public.satellite_catalog IS 'Metadata for latest high-resolution imagery assets in the region.';
