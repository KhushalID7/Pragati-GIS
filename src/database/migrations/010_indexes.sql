-- spatial_layers
CREATE INDEX idx_sl_geom
  ON spatial_layers USING GIST (geom);
CREATE INDEX idx_sl_layer_type
  ON spatial_layers (layer_type);
CREATE INDEX idx_sl_cv_augmented
  ON spatial_layers ((attributes->>'is_cv_augmented'))
  WHERE attributes->>'is_cv_augmented' = 'true';  -- NEW: partial index for CV records

-- points_of_interest
CREATE INDEX idx_poi_geom ON points_of_interest USING GIST (geom);
CREATE INDEX idx_poi_city_type ON points_of_interest (city, poi_type);
CREATE INDEX idx_poi_category ON points_of_interest (category);

-- h3_hex_cache
CREATE INDEX idx_h3_center_geom ON h3_hex_cache USING GIST (center_geom);
CREATE INDEX idx_h3_city_resolution ON h3_hex_cache (city, resolution);
CREATE INDEX idx_h3_hotspot_type ON h3_hex_cache (hotspot_type, composite_score);
CREATE INDEX idx_h3_future_growth ON h3_hex_cache (score_future_growth DESC NULLS LAST);  -- NEW
CREATE INDEX idx_h3_optimal ON h3_hex_cache (optimal_selection) WHERE optimal_selection = true;  -- NEW

-- isochrone_cache
CREATE INDEX idx_isochrone_origin ON isochrone_cache USING GIST (origin_geom);

-- analysis_sessions
CREATE INDEX idx_sessions_user ON analysis_sessions (user_id, computed_at DESC);

-- discovery_sessions (NEW)
CREATE INDEX idx_discovery_user ON discovery_sessions (user_id, computed_at DESC);
CREATE INDEX idx_discovery_category ON discovery_sessions (category, computed_at DESC);

-- nl_query_log (NEW)
CREATE INDEX idx_nl_user ON nl_query_log (user_id, queried_at DESC);
