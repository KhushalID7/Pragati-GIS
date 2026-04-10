CREATE TABLE spatial_layers (
  id             uuid                    PRIMARY KEY DEFAULT gen_random_uuid(),
  layer_type     text                    NOT NULL
                   CHECK (layer_type IN (
                     'demographic', 'transport', 'poi', 'land_use', 'environmental'
                   )),
  source_name    text                    NOT NULL,
  source_url     text,
  data_vintage   date                    NOT NULL,
  license_type   text,
  geom           geometry(MultiPolygon, 4326) NOT NULL,
  attributes     jsonb,
  ingested_at    timestamptz             DEFAULT now()
);

COMMENT ON TABLE spatial_layers IS 'Master registry of all ingested geospatial polygon features. Includes CV-augmented records from Sentinel-2 pipeline (attributes.is_cv_augmented = true).';
COMMENT ON COLUMN spatial_layers.attributes IS 'Layer-specific key-value store. For CV records: is_cv_augmented (bool), cv_confidence (float 0-1).';
