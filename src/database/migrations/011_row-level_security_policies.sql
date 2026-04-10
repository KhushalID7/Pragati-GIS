ALTER TABLE spatial_layers      ENABLE ROW LEVEL SECURITY;
ALTER TABLE points_of_interest  ENABLE ROW LEVEL SECURITY;
ALTER TABLE h3_hex_cache        ENABLE ROW LEVEL SECURITY;
ALTER TABLE scoring_config      ENABLE ROW LEVEL SECURITY;
ALTER TABLE isochrone_cache     ENABLE ROW LEVEL SECURITY;
ALTER TABLE analysis_sessions   ENABLE ROW LEVEL SECURITY;
ALTER TABLE discovery_sessions  ENABLE ROW LEVEL SECURITY;   -- NEW
ALTER TABLE nl_query_log        ENABLE ROW LEVEL SECURITY;   -- NEW

-- Base spatial data: authenticated users read; service role writes
CREATE POLICY "Authenticated read spatial_layers"
  ON spatial_layers FOR SELECT TO authenticated USING (true);
CREATE POLICY "Authenticated read poi"
  ON points_of_interest FOR SELECT TO authenticated USING (true);
CREATE POLICY "Public read h3_hex_cache"
  ON h3_hex_cache FOR SELECT TO authenticated USING (true);

-- scoring_config: read globals or own configs
CREATE POLICY "Read global and own scoring_config"
  ON scoring_config FOR SELECT TO authenticated
  USING (user_id IS NULL OR user_id = auth.uid());
CREATE POLICY "Users insert own scoring_config"
  ON scoring_config FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid());

-- analysis_sessions: users see own sessions only
CREATE POLICY "Users read own analysis sessions"
  ON analysis_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own analysis sessions"
  ON analysis_sessions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- discovery_sessions (NEW): users see own sessions only
CREATE POLICY "Users read own discovery sessions"
  ON discovery_sessions FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own discovery sessions"
  ON discovery_sessions FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- nl_query_log (NEW): users see own queries only
CREATE POLICY "Users read own nl queries"
  ON nl_query_log FOR SELECT TO authenticated USING (user_id = auth.uid());
CREATE POLICY "Users insert own nl queries"
  ON nl_query_log FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

-- isochrone_cache: shared cache readable by all authenticated users
CREATE POLICY "Authenticated read isochrone_cache"
  ON isochrone_cache FOR SELECT TO authenticated USING (true);
