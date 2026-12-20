-- Documentation for catalog products (manuals, data sheets, specification pages), shared by every inventory row of the
-- same product (maker and model or part number). A cached PDF lives in the media folder as <id>.pdf. Additive only.
CREATE TABLE product_documents (
  id uuid PRIMARY KEY,
  product_key text NOT NULL,
  data jsonb NOT NULL,
  revision integer NOT NULL DEFAULT 0,
  sha256 text,
  size integer,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_documents_product ON product_documents(product_key);
