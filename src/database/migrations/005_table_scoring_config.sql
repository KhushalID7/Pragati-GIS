CREATE TABLE scoring_config (
  id                         uuid           PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                    uuid           REFERENCES auth.users(id),
  config_name                text           NOT NULL,
  is_default                 boolean        DEFAULT false,
  weight_demographic         numeric(4,3)   NOT NULL CHECK (weight_demographic BETWEEN 0.05 AND 0.5),
  weight_transport           numeric(4,3)   NOT NULL CHECK (weight_transport BETWEEN 0.05 AND 0.4),
  weight_poi                 numeric(4,3)   NOT NULL CHECK (weight_poi BETWEEN 0.05 AND 0.35),
  weight_land_use            numeric(4,3)   NOT NULL CHECK (weight_land_use BETWEEN 0.05 AND 0.3),
  weight_environmental       numeric(4,3)   NOT NULL CHECK (weight_environmental BETWEEN 0.05 AND 0.2),
  decay_function             text           NOT NULL DEFAULT 'inverse'
                               CHECK (decay_function IN ('inverse', 'gaussian', 'linear')),
  decay_bandwidth_m          integer        NOT NULL DEFAULT 1000,
  min_population_radius_m    integer        NOT NULL DEFAULT 5000,
  min_population_threshold   integer        NOT NULL DEFAULT 50000,
  competitor_density_cap     integer        NOT NULL DEFAULT 5,
  created_at                 timestamptz    DEFAULT now(),
  CONSTRAINT weights_sum_to_one CHECK (
    ABS((weight_demographic + weight_transport + weight_poi +
         weight_land_use + weight_environmental) - 1.0) < 0.001
  )
);
