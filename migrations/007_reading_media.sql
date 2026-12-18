-- A photo of the dashboard taken with an odometer (and Minder) reading. Additive only.
-- Files live in the media folder beside service photos; this row links one to its reading.
CREATE TABLE reading_media (
  id uuid PRIMARY KEY,
  vehicle_id text NOT NULL REFERENCES vehicles(id),
  reading_id uuid NOT NULL REFERENCES odometer_readings(id),
  data jsonb NOT NULL,
  sha256 text NOT NULL,
  size integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX reading_media_reading ON reading_media(vehicle_id, reading_id);
