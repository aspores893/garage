-- Milestone 3: maintenance planning journey and imported service history.
-- Additive only. Earlier migrations are unchanged.

-- Append-only odometer history. vehicles.data.odometer/asOf remain a cache of the
-- latest effective reading and are written in the same transaction.
CREATE TABLE odometer_readings (
  id uuid PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES vehicles(id),
  observed_on date NOT NULL,
  miles integer NOT NULL CHECK (miles BETWEEN 0 AND 2000000),
  source text NOT NULL CHECK (source IN ('owner','session','record','import','backfill')),
  session_id uuid NULL,
  note text NOT NULL DEFAULT '',
  superseded_by uuid NULL REFERENCES odometer_readings(id),
  recorded_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (vehicle_id, session_id) REFERENCES service_sessions(vehicle_id, id)
);
CREATE INDEX odometer_vehicle_date ON odometer_readings(vehicle_id, observed_on DESC, miles DESC) WHERE superseded_by IS NULL;
CREATE UNIQUE INDEX odometer_one_per_session ON odometer_readings(session_id) WHERE session_id IS NOT NULL AND superseded_by IS NULL;

-- What the Honda dashboard actually displayed. Never derived from mileage.
CREATE TABLE minder_observations (
  id uuid PRIMARY KEY,
  vehicle_id text NOT NULL CHECK (vehicle_id = 'crv') REFERENCES vehicles(id),
  observed_on date NOT NULL,
  miles integer NULL CHECK (miles BETWEEN 0 AND 2000000),
  raw_code text NOT NULL DEFAULT '',
  main_code text NULL CHECK (main_code IN ('A','B')),
  sub_codes text[] NOT NULL DEFAULT '{}',
  oil_life_pct smallint NULL CHECK (oil_life_pct BETWEEN 0 AND 100),
  session_id uuid NULL,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  CHECK (raw_code <> '' OR (main_code IS NULL AND sub_codes = '{}')),
  CHECK (raw_code <> '' OR oil_life_pct IS NOT NULL),
  FOREIGN KEY (vehicle_id, session_id) REFERENCES service_sessions(vehicle_id, id)
);
CREATE INDEX minder_vehicle_date ON minder_observations(vehicle_id, observed_on DESC, recorded_at DESC);

-- A decision not to do required work now. Never a completion.
CREATE TABLE deferrals (
  id uuid PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES vehicles(id),
  task_id text NOT NULL,
  requirement_key text NULL,
  reason text NOT NULL CHECK (length(btrim(reason)) > 0),
  deferred_on date NOT NULL,
  miles integer NULL CHECK (miles BETWEEN 0 AND 2000000),
  until_date date NULL,
  until_miles integer NULL CHECK (until_miles BETWEEN 0 AND 2000000),
  session_id uuid NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved','withdrawn')),
  resolved_session_id uuid NULL,
  resolved_on date NULL,
  revision integer NOT NULL DEFAULT 0 CHECK (revision >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (vehicle_id, session_id) REFERENCES service_sessions(vehicle_id, id),
  FOREIGN KEY (vehicle_id, resolved_session_id) REFERENCES service_sessions(vehicle_id, id),
  CHECK ((status = 'resolved') = (resolved_on IS NOT NULL))
);
CREATE UNIQUE INDEX one_open_deferral ON deferrals(vehicle_id, task_id) WHERE status = 'open';

-- Provenance for records imported from an external history source (e.g. CARFAX).
-- kind='service' rows own exactly one finished service session; kind='administrative'
-- rows (title, registration) are kept as records and never affect maintenance.
CREATE TABLE history_imports (
  import_key text PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES vehicles(id),
  source_id text NOT NULL,
  kind text NOT NULL CHECK (kind IN ('service','administrative')),
  event_date date NOT NULL,
  miles integer NULL CHECK (miles BETWEEN 0 AND 2000000),
  provider text NOT NULL,
  descriptions jsonb NOT NULL,
  session_id uuid NULL,
  source_hash text NOT NULL,
  imported_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (vehicle_id, session_id) REFERENCES service_sessions(vehicle_id, id),
  CHECK ((kind = 'service') = (session_id IS NOT NULL))
);
CREATE INDEX history_imports_vehicle ON history_imports(vehicle_id, event_date DESC);
CREATE UNIQUE INDEX history_imports_session ON history_imports(session_id) WHERE session_id IS NOT NULL;

-- Backfill readings from existing odometer log entries and finished sessions.
INSERT INTO odometer_readings (id, vehicle_id, observed_on, miles, source, session_id, note)
SELECT e.id, e.vehicle_id, (e.data->>'date')::date, (e.data->>'odometer')::int, 'backfill', NULL, 'From odometer log'
FROM entries e
WHERE e.kind = 'odometer' AND e.data->>'odometer' IS NOT NULL AND e.data->>'date' IS NOT NULL;

INSERT INTO odometer_readings (id, vehicle_id, observed_on, miles, source, session_id, note)
SELECT gen_random_uuid(), s.vehicle_id, (s.work->>'date')::date, (s.work->>'odometer')::int, 'session', s.id, ''
FROM service_sessions s
WHERE s.status = 'finished' AND s.work->>'odometer' IS NOT NULL AND s.work->>'date' IS NOT NULL;

-- A cached vehicle reading with no matching log row becomes a backfilled reading.
INSERT INTO odometer_readings (id, vehicle_id, observed_on, miles, source, session_id, note)
SELECT gen_random_uuid(), v.id, (v.data->>'asOf')::date, (v.data->>'odometer')::int, 'backfill', NULL, 'From vehicle profile'
FROM vehicles v
WHERE v.data->>'odometer' IS NOT NULL AND v.data->>'asOf' IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM odometer_readings r
    WHERE r.vehicle_id = v.id AND r.observed_on = (v.data->>'asOf')::date AND r.miles = (v.data->>'odometer')::int
  );
