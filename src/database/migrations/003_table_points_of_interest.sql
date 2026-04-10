CREATE TABLE points_of_interest (
  id            uuid                  PRIMARY KEY DEFAULT gen_random_uuid(),
  osm_id        bigint,
  category      text                  NOT NULL,
  subcategory   text,
  poi_type      text                  CHECK (poi_type IN ('competitor', 'anchor', 'complementary')),
  name          text,
  geom          geometry(Point, 4326) NOT NULL,
  city          text                  NOT NULL,
  state         text                  NOT NULL DEFAULT 'Gujarat',
  attributes    jsonb
);
