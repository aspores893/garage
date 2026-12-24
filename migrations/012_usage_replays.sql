-- Screen replays of how the owner used the app (owner, 2026-12-24: "replays like mouseflow"). A run is one opening of the
-- app, as in usage_events; its parts are gzipped rrweb events, in order. Typing is included (the owner is the only user).
CREATE TABLE usage_replays (
  run uuid NOT NULL,
  part integer NOT NULL,
  from_at timestamptz NOT NULL,
  to_at timestamptz NOT NULL,
  data bytea NOT NULL,
  received_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run, part)
);
