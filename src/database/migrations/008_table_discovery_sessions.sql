CREATE TABLE discovery_sessions (
  id                     uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                uuid            REFERENCES auth.users(id),
  anchor_lat             numeric(9,6)    NOT NULL,
  anchor_lng             numeric(9,6)    NOT NULL,
  radius_m               integer         NOT NULL,
  category               text            NOT NULL,
  config_id              uuid            REFERENCES scoring_config(id),
  total_hexes_evaluated  integer,
  optimal_hexes_count    integer,        -- count of top 5% hexes
  top_score              numeric(5,2),
  avg_score              numeric(5,2),
  future_readiness_used  boolean         DEFAULT false,
  computed_at            timestamptz     DEFAULT now()
);

COMMENT ON TABLE discovery_sessions IS 'Audit log for Discovery Mode queries (radius-based zone finder).';
