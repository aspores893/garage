CREATE TABLE vehicles (id text PRIMARY KEY CHECK(id IN ('camry','crv')), data jsonb NOT NULL);
INSERT INTO vehicles (id,data) VALUES
('camry','{"id":"camry","odometer":null,"asOf":null,"vin":"","trim":"LE","inService":null,"flags":[]}'),
('crv','{"id":"crv","odometer":null,"asOf":null,"vin":"","trim":"","inService":null,"flags":[]}');
CREATE TABLE service_sessions (id uuid PRIMARY KEY, vehicle_id text NOT NULL REFERENCES vehicles(id),
 revision integer NOT NULL DEFAULT 0 CHECK(revision>=0), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','finished')),
 version text NOT NULL, tasks jsonb NOT NULL, work jsonb NOT NULL, updated_at timestamptz NOT NULL DEFAULT now(),
 CONSTRAINT service_vehicle_identity UNIQUE(vehicle_id,id));
CREATE INDEX service_vehicle_updated ON service_sessions(vehicle_id,updated_at DESC);
CREATE TABLE session_audit (id uuid REFERENCES service_sessions(id) NOT NULL, revision integer NOT NULL, data jsonb NOT NULL, PRIMARY KEY(id,revision));
CREATE TABLE media (id uuid PRIMARY KEY, vehicle_id text NOT NULL REFERENCES vehicles(id),
 session_id uuid NOT NULL REFERENCES service_sessions(id), task text NOT NULL, step text NOT NULL, position text NOT NULL,
 instance text NOT NULL, data jsonb NOT NULL, sha256 text NOT NULL, size integer NOT NULL CHECK(size>0),
 FOREIGN KEY(vehicle_id,session_id) REFERENCES service_sessions(vehicle_id,id));
CREATE INDEX media_lookup ON media(vehicle_id,task,step,position);
CREATE INDEX media_session ON media(session_id);
CREATE TABLE entries (id uuid PRIMARY KEY, vehicle_id text NOT NULL REFERENCES vehicles(id), kind text NOT NULL,
 revision integer NOT NULL DEFAULT 0, data jsonb NOT NULL);
CREATE INDEX entries_vehicle_kind ON entries(vehicle_id,kind);
CREATE TABLE reports (id uuid PRIMARY KEY, session_id uuid NOT NULL REFERENCES service_sessions(id),
 revision integer NOT NULL CHECK(revision>0), created_at timestamptz NOT NULL DEFAULT now(),
 options jsonb NOT NULL, data jsonb NOT NULL, CONSTRAINT report_revision UNIQUE(session_id,revision));
