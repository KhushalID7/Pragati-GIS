CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- HACKATHON NOTE:
-- H3 bindings via h3-pg are NOT available on Supabase free tier.
-- H3 index strings and metrics MUST be pre-computed locally via Python h3-py.
