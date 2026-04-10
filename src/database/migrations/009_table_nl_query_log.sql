CREATE TABLE nl_query_log (
  id                  uuid            PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             uuid            REFERENCES auth.users(id),
  raw_query           text            NOT NULL,
  llm_model           text            NOT NULL DEFAULT 'claude-sonnet-4-20250514',
  generated_weights   jsonb,          -- the JSON weights output by the LLM
  validation_passed   boolean,        -- did the weights sum to 1.0?
  retried             boolean         DEFAULT false,  -- was a correction re-prompt sent?
  reasoning           text,           -- the reasoning field from LLM output
  latency_ms          integer,        -- Anthropic API response time
  applied_to_session  uuid            REFERENCES analysis_sessions(id),
  queried_at          timestamptz     DEFAULT now()
);

COMMENT ON TABLE nl_query_log IS 'Log of all LLM-translated natural language queries. Used for model improvement and debugging.';
