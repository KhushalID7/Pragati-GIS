CREATE TABLE analysis_sessions (
  id                       uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                  uuid            REFERENCES auth.users(id),
  origin_lat               numeric(9,6)    NOT NULL,
  origin_lng               numeric(9,6)    NOT NULL,
  config_id                uuid            REFERENCES scoring_config(id),
  custom_weights_used      boolean         DEFAULT false,
  nl_query_used            boolean         DEFAULT false,   -- NEW: was the LLM translator used?
  composite_score          numeric(5,2),
  threshold_passed         boolean,
  score_demographic        numeric(5,2),
  score_transport          numeric(5,2),
  score_poi                numeric(5,2),
  score_land_use           numeric(5,2),
  score_environmental      numeric(5,2),
  nearest_highway_m        integer,
  nearest_metro_m          integer,
  competitors_within_1km   integer,
  flood_zone               text,
  zoning                   text,
  catchment_pop_5km        integer,
  radius_m                 integer,
  computed_at              timestamptz     DEFAULT now()
);
