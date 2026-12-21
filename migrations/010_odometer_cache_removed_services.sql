-- A reading saved by a service removed from History no longer counts (cleanup chunk 3). Recompute each vehicle's
-- cached odometer once from the readings that still count; later removals and restores refresh it in the app.
UPDATE vehicles v SET data = v.data || coalesce((
  SELECT jsonb_build_object('odometer', r.miles, 'asOf', r.observed_on)
  FROM odometer_readings r
  WHERE r.vehicle_id = v.id AND r.superseded_by IS NULL
    AND NOT EXISTS (SELECT 1 FROM service_sessions s WHERE s.id = r.session_id AND s.work->>'removedAt' IS NOT NULL)
  ORDER BY r.observed_on DESC, r.miles DESC, r.recorded_at DESC LIMIT 1
), jsonb_build_object('odometer', NULL, 'asOf', NULL));
