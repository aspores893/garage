CREATE TABLE garage_setup_revisions (
  scope text NOT NULL CHECK (scope IN ('camry','crv','equipment')),
  revision integer NOT NULL CHECK (revision > 0),
  data jsonb NOT NULL,
  saved_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (scope, revision)
);
