CREATE TABLE IF NOT EXISTS small_business_listings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  business_name text NOT NULL,
  business_category text,
  description text,
  address_text text,
  phone text,
  latitude double precision,
  longitude double precision,
  geom geometry(Point, 4326),
  is_verified boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  title text NOT NULL,
  description text NOT NULL,
  latitude double precision,
  longitude double precision,
  location_geom geometry(Point, 4326),
  image_url text,
  image_public_id text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewing', 'resolved', 'rejected')),
  moderation_label text NOT NULL DEFAULT 'pending' CHECK (moderation_label IN ('pending', 'accepted', 'flagged')),
  moderation_confidence numeric(5,2),
  moderation_reason text,
  extracted_entities jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS user_location_consents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  consent_granted boolean NOT NULL,
  latitude double precision,
  longitude double precision,
  accuracy_m double precision,
  captured_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_small_business_created_at ON small_business_listings(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_small_business_geom ON small_business_listings USING GIST (geom);
CREATE INDEX IF NOT EXISTS idx_small_business_name ON small_business_listings (business_name);

CREATE INDEX IF NOT EXISTS idx_user_tickets_created_at ON user_tickets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_tickets_status ON user_tickets(status);
CREATE INDEX IF NOT EXISTS idx_user_tickets_label ON user_tickets(moderation_label);
CREATE INDEX IF NOT EXISTS idx_user_tickets_geom ON user_tickets USING GIST (location_geom);

CREATE INDEX IF NOT EXISTS idx_location_consents_user_time ON user_location_consents(user_id, captured_at DESC);
