-- The owner's photo of one of their own tools, shown when a tool is tapped in a step or in preparation.
-- One photo per tool name, shared by both vehicles. Files live in the media folder beside service photos. Additive only.
CREATE TABLE tool_media (
  id uuid PRIMARY KEY,
  tool text NOT NULL,
  data jsonb NOT NULL,
  sha256 text NOT NULL,
  size integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tool_media_tool ON tool_media(tool);
