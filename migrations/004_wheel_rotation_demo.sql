CREATE TABLE wheel_rotation_demo (
  vehicle_id text PRIMARY KEY REFERENCES vehicles(id),
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  actions jsonb NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(actions) = 'array'),
  updated_at timestamptz NOT NULL DEFAULT now()
);
