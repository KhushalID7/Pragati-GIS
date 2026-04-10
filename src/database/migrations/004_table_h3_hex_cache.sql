CREATE TABLE h3_hex_cache (
  h3_index              text              PRIMARY KEY,
  resolution            smallint          NOT NULL CHECK (resolution IN (8, 9, 10)),
  city                  text              NOT NULL,
  composite_score       numeric(5,2),
  score_demographic     numeric(5,2),
  score_transport       numeric(5,2),
  score_poi             numeric(5,2),
  score_land_use        numeric(5,2),
  score_environmental   numeric(5,2),
  score_future_growth   numeric(5,2),     -- NEW: Random Forest predicted growth percentile (0-100)
  cluster_label         integer,
  hotspot_type          text              CHECK (hotspot_type IN ('hot', 'cold', 'neutral', NULL)),
  optimal_selection     boolean           DEFAULT false,  -- NEW: true if top 5% within a discovery query
  center_geom           geometry(Point, 4326) NOT NULL,
  computed_at           timestamptz       DEFAULT now(),
  growth_predicted_at   timestamptz       -- NEW: timestamp of last growth model inference
);

COMMENT ON COLUMN h3_hex_cache.score_future_growth IS 'Predicted population density growth percentile (0-100) from Random Forest model. Null until pipeline runs.';
COMMENT ON COLUMN h3_hex_cache.optimal_selection IS 'Set true by the discover-zones API for the top 5% of hexes in a given query. Reset on each discovery run.';
