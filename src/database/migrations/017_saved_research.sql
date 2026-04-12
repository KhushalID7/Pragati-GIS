-- 017: Saved Research Table (explicit company saves)
-- Enables companies to persist specific site analysis results.

CREATE TABLE saved_research (
    id                uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id           uuid            NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    domain            text            NOT NULL,
    latitude          numeric(12,8)   NOT NULL,
    longitude         numeric(12,8)   NOT NULL,
    composite_score   numeric(5,2)    NOT NULL,
    analysis_data     jsonb           NOT NULL,
    catchment_data    jsonb           DEFAULT '[]'::jsonb,
    created_at        timestamptz     DEFAULT now()
);

-- Indexes
CREATE INDEX idx_saved_research_user ON saved_research (user_id, created_at DESC);
CREATE INDEX idx_saved_research_domain ON saved_research (domain);

-- RLS
ALTER TABLE saved_research ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can only see their own saved research"
ON saved_research FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Users can only insert their own saved research"
ON saved_research FOR INSERT
TO authenticated
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can only delete their own saved research"
ON saved_research FOR DELETE
TO authenticated
USING (user_id = auth.uid());

COMMENT ON TABLE saved_research IS 'Stores explicit site analysis snapshots saved by company users.';
