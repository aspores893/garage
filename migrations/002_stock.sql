CREATE TABLE stock_movements (
 id uuid PRIMARY KEY,
 vehicle_id text NOT NULL REFERENCES vehicles(id),
 inventory_id uuid NOT NULL,
 amount numeric NOT NULL CHECK(amount > 0),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX stock_movements_inventory ON stock_movements(vehicle_id,inventory_id,created_at);
