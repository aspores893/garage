-- How the owner uses the app during jobs (owner, 2026-12-24): screens, taps, videos and time away, so trouble spots can
-- be found afterwards. Stays in this database. No link to service_sessions: a canceled visit's events are kept.
CREATE TABLE usage_events (
  run uuid NOT NULL,
  seq integer NOT NULL,
  at timestamptz NOT NULL,
  kind text NOT NULL,
  label text NOT NULL DEFAULT '',
  data jsonb NOT NULL DEFAULT '{}',
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run, seq)
);
CREATE INDEX usage_events_at ON usage_events(at);
