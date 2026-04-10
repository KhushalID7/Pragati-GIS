INSERT INTO scoring_config (
  config_name, is_default,
  weight_demographic, weight_transport, weight_poi, weight_land_use, weight_environmental,
  decay_function, decay_bandwidth_m, min_population_radius_m, min_population_threshold,
  competitor_density_cap
) VALUES
(
  'Retail Supermarket', true,
  0.30, 0.25, 0.20, 0.15, 0.10,
  'inverse', 1000, 5000, 50000, 5
),
(
  'EV Charging Station', false,
  0.20, 0.35, 0.15, 0.20, 0.10,
  'inverse', 2000, 5000, 20000, 10
),
(
  'Telecom Tower', false,
  0.20, 0.30, 0.10, 0.30, 0.10,
  'gaussian', 1500, 2000, 10000, 20
),
(
  'Warehouse / Logistics', false,
  0.10, 0.40, 0.10, 0.30, 0.10,
  'linear', 3000, 10000, 5000, 30
);
