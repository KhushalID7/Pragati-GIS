-- Pragati GIS DB schema extension V3.0

-- Drop old constraint, add expanded set
ALTER TABLE spatial_layers
  DROP CONSTRAINT IF EXISTS spatial_layers_layer_type_check;

ALTER TABLE spatial_layers
  ADD CONSTRAINT spatial_layers_layer_type_check
  CHECK (layer_type IN (
    -- Existing v2.0 layers
    'demographic',
    'transport',
    'poi',
    'land_use',
    'environmental',
    -- New v3.0 domain layers
    'building_footprint',   -- Overture Maps / Open Buildings density polygons
    'power_grid',           -- DISCOM substations and transmission lines
    'freight_network',      -- FASTag corridors, ICDs, freight zones
    'telecom_coverage',     -- Signal coverage polygons, OFC cable routes
    'renewable_resource',   -- Solar/Wind/Hydro potential zones
    'nighttime_lights',     -- VIIRS luminosity grid (vectorized)
    'wasteland',            -- NRSC wasteland classification polygons
    'flood_plain',          -- Extended flood mapping (Bhuvan + IMD)
    'seismic_zone',         -- BIS IS:1893 seismic zone polygons
    'ev_subsidy_zone',      -- State EV policy geofences
    'industrial_zone',      -- Gati Shakti / GIDC industrial zones
    'solar_potential',      -- Global Solar Atlas potential zones
    'wind_potential'        -- Global Wind Atlas potential zones
  ));

COMMENT ON COLUMN spatial_layers.layer_type IS
  'Classifies the geospatial dataset type. Domain-specific types added in v3.0.';

CREATE TABLE IF NOT EXISTS building_footprints (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  source              text          NOT NULL CHECK (source IN (
                        'overture_maps',
                        'google_open_buildings_v3',
                        'sentinel2_cv'    -- from existing CV pipeline
                      )),
  geom                geometry(Polygon, 4326) NOT NULL,
  city                text          NOT NULL DEFAULT 'ahmedabad',

  -- Classification
  building_type       text          CHECK (building_type IN (
                        'residential_sdu',  -- single dwelling unit (house/villa)
                        'residential_mdu',  -- multi-dwelling unit (apartment block)
                        'commercial',
                        'industrial',
                        'mixed_use',
                        'unknown'
                      )),
  floor_count         smallint,           -- estimated number of floors (null if unknown)
  footprint_area_sqm  numeric(10,2),      -- ground footprint in square metres
  height_m            numeric(6,1),       -- estimated height (null if not inferred)
  total_floor_area_sqm numeric(12,2)      -- footprint × floor_count (derived)
    GENERATED ALWAYS AS (footprint_area_sqm * COALESCE(floor_count, 1)) STORED,

  -- Density proxy fields
  estimated_households integer,     -- for MDU: floor_count × units_per_floor estimate
  cv_confidence        numeric(4,3), -- confidence score if from Sentinel-2 CNN

  ingested_at         timestamptz   DEFAULT now()
);

COMMENT ON TABLE building_footprints IS
  'Individual building polygons from Overture Maps and Google Open Buildings V3.
   Used for residential density (Retail), MDU deficit proxy (EV), and
   building height obstruction analysis (Telecom).';

COMMENT ON COLUMN building_footprints.building_type IS
  'residential_mdu (apartments) is critical for EV scoring — MDU residents
   lack home charging and depend on public chargers.';

CREATE TABLE IF NOT EXISTS power_infrastructure (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_type            text          NOT NULL CHECK (asset_type IN (
                          'substation_33kv',
                          'substation_11kv',
                          'substation_132kv',
                          'substation_220kv',
                          'substation_400kv',
                          'transmission_line_hv',  -- High Voltage (220kV+)
                          'transmission_line_mv',  -- Medium Voltage (33–132kV)
                          'distribution_feeder',   -- 11kV distribution
                          'ht_pole',               -- high tension pole
                          'solar_park_grid_point'  -- dedicated RE evacuation point
                        )),
  discom_operator       text,         -- 'UGVCL' | 'MGVCL' | 'DGVCL' | 'PGVCL'
  geom                  geometry(Point, 4326),     -- for substations
  line_geom             geometry(LineString, 4326), -- for transmission lines (nullable)
  city                  text,
  state                 text          DEFAULT 'Gujarat',

  -- Capacity metrics
  voltage_kv            numeric(6,1), -- operating voltage
  capacity_mva          numeric(8,2), -- rated capacity in Megavolt-Amperes
  available_load_mva    numeric(8,2), -- remaining available capacity (from DISCOM reports)
  load_utilization_pct  numeric(5,2), -- current utilization % (0–100)

  -- EV-specific
  ev_ready              boolean       DEFAULT false,  -- has EV charging tariff enabled
  max_ev_charger_kw     numeric(6,1),  -- max charger kW this feeder can support

  source_name           text,
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE power_infrastructure IS
  'DISCOM electrical grid assets. Primary source: UGVCL/MGVCL substation data.
   Proximity to high-capacity substations is a Hard Gate for EV fast chargers
   and a CapEx proxy for Renewable Energy evacuation.';

CREATE TABLE IF NOT EXISTS freight_nodes (
  id                  uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  node_type           text          NOT NULL CHECK (node_type IN (
                        'seaport',
                        'airport_cargo',
                        'icd',               -- Inland Container Depot
                        'dry_port',
                        'rail_freight_terminal',
                        'dfc_corridor',      -- Dedicated Freight Corridor segment
                        'toll_plaza',
                        'logistics_park',    -- GIDC / Gati Shakti designated park
                        'multimodal_hub'
                      )),
  name                text          NOT NULL,
  geom                geometry(Point, 4326),      -- for nodes
  corridor_geom       geometry(LineString, 4326), -- for DFC corridor segments
  state               text          DEFAULT 'Gujarat',

  -- Capacity & throughput
  annual_teu_capacity  integer,     -- twenty-foot equivalent units (containers)
  freight_volume_tpa   integer,     -- tonnes per annum
  runway_length_m      integer,     -- for airports only

  -- FASTag / toll metrics (for toll_plaza type)
  avg_daily_vehicles   integer,
  heavy_vehicle_pct    numeric(5,2), -- % of vehicles classified as heavy freight
  avg_wait_time_min    numeric(5,1), -- average toll wait time in minutes

  -- Rail freight metrics
  broad_gauge          boolean,
  dfc_connected        boolean      DEFAULT false,

  source_name         text,
  data_vintage        date,
  ingested_at         timestamptz   DEFAULT now()
);

COMMENT ON TABLE freight_nodes IS
  'Macro-logistics infrastructure nodes. Used in Warehouse scoring for
   multi-modal connectivity analysis. FASTag toll data measures freight
   corridor congestion. DFC proximity is a premium Logistics multiplier.';

CREATE TABLE IF NOT EXISTS telecom_infrastructure (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_type            text          NOT NULL CHECK (asset_type IN (
                          'macro_cell_tower',    -- existing tower (Jio/Airtel/Vi)
                          'small_cell',
                          'rooftop_bts',
                          'ofc_route',           -- optical fiber cable route
                          'ofc_node',            -- OFC junction/manhole point
                          'bharatnet_olt',       -- BharatNet optical line terminal
                          'emf_restricted_zone', -- TRAI EMF saturation zone polygon
                          'aviation_height_zone' -- airport height restriction polygon
                        )),
  operator              text,         -- 'Jio' | 'Airtel' | 'Vi' | 'BSNL' | 'multiple'
  geom                  geometry(Point, 4326),       -- for towers and nodes
  route_geom            geometry(LineString, 4326),  -- for OFC routes
  zone_geom             geometry(Polygon, 4326),     -- for restriction zones
  city                  text,
  state                 text          DEFAULT 'Gujarat',

  -- Tower specifications
  tower_height_m        numeric(6,1),
  technology            text[],       -- ['2G', '3G', '4G', '5G']
  frequency_bands       text[],       -- ['700MHz', '1800MHz', '3500MHz']
  coverage_radius_m     integer,      -- broadcast radius in metres

  -- Fiber specifications
  ofc_type              text,         -- 'single_mode' | 'multi_mode'
  fiber_capacity_gbps   integer,

  -- EMF zone data
  emf_current_density   numeric(6,3), -- V/m — current EMF density reading
  emf_legal_limit       numeric(6,3), -- TRAI legal limit for this zone type
  emf_headroom_pct      numeric(5,2), -- remaining headroom before hitting limit

  -- Backhaul
  fiber_connected       boolean       DEFAULT false,
  nearest_ofc_m         integer,      -- distance to nearest OFC route in metres

  source_name           text,         -- 'trai_tarang_sanchar' | 'opencellid' | 'cellmapper'
  trai_tower_id         text,         -- TRAI registry ID if from Tarang Sanchar
  cellid_id             bigint,       -- OpenCelliD cell ID
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE telecom_infrastructure IS
  'Existing telecom assets. Used for White Space detection (zero towers + high population
   = monopoly premium) and Hard Gate checks (EMF headroom, fiber proximity for 5G).';

CREATE TABLE IF NOT EXISTS renewable_resources (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_type         text          NOT NULL CHECK (resource_type IN (
                          'solar_ghi',        -- Global Horizontal Irradiation zone
                          'solar_dni',        -- Direct Normal Irradiation zone
                          'wind_100m',        -- Wind speed zone at 100m hub height
                          'wind_200m',        -- Wind speed zone at 200m hub height
                          'hydro_stream',     -- Stream / river segment with flow data
                          'hydro_reservoir',  -- Reservoir / dam
                          'biomass_zone',     -- Agricultural waste generation zone
                          'rooftop_solar'     -- Google Solar API data (parcel level)
                        )),
  geom                  geometry(MultiPolygon, 4326),   -- resource potential zone
  line_geom             geometry(LineString, 4326),     -- for hydro streams
  state                 text          DEFAULT 'Gujarat',

  -- Solar metrics
  ghi_kwh_m2_yr         numeric(8,2), -- Annual GHI in kWh/m²/year
  dni_kwh_m2_yr         numeric(8,2), -- Annual DNI in kWh/m²/year
  pv_potential_kwh_kwp  numeric(6,2), -- PV power output (kWh per kWp installed)
  avg_peak_sun_hours    numeric(4,1), -- average peak sun hours per day

  -- Wind metrics
  wind_speed_ms         numeric(5,2), -- mean wind speed in m/s
  wind_capacity_factor  numeric(4,3), -- 0.0–1.0 (ratio of actual to max output)
  turbulence_intensity  numeric(4,3), -- wind variability (lower = more predictable)

  -- Hydro metrics
  stream_flow_cumecs    numeric(8,2), -- flow rate in m³/second
  head_m                numeric(6,1), -- elevation drop in metres
  micro_hydro_potential_kw numeric(8,1),

  -- Biomass metrics
  crop_residue_tpa      integer,      -- crop residue available within 50km in TPA
  biomass_species       text[],       -- ['bagasse', 'rice_husk', 'mustard_stalk']

  -- Rooftop solar (Google Solar API)
  usable_roof_area_sqm  numeric(10,2),
  max_array_panels      integer,
  yearly_energy_kwh     numeric(10,2),
  carbon_offset_kgco2   numeric(10,2),

  source_name           text,         -- 'global_solar_atlas' | 'global_wind_atlas' | 'india_wris' | 'google_solar_api'
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE renewable_resources IS
  'Natural resource intensity data for Renewable Energy domain.
   Solar: GHI/DNI from Global Solar Atlas. Wind: speed/capacity factor from Global Wind Atlas.
   Hydro: flow data from India WRIS. Biomass: from Agricultural Census.';

CREATE TABLE IF NOT EXISTS upi_spending (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  pincode               text          NOT NULL,
  geom                  geometry(Polygon, 4326),  -- pincode boundary polygon

  -- Transaction metrics
  period_month          date          NOT NULL,   -- YYYY-MM-01
  total_transactions    bigint,       -- total UPI transactions in the month
  total_value_cr        numeric(14,2),-- total transaction value in crores INR
  avg_transaction_value numeric(10,2),-- average value per transaction in INR
  unique_users          integer,      -- estimated unique UPI users (anonymized)

  -- Derived indices
  spending_velocity     numeric(8,2), -- transactions / population estimate
  premium_spend_ratio   numeric(4,3), -- ratio of transactions > ₹5000

  source_name           text          DEFAULT 'npci_data_gov_in',
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE upi_spending IS
  'NPCI UPI transaction data by pincode — proxy for local purchasing power and spending
   velocity. High avg_transaction_value + high spending_velocity = premium retail target.
   Used exclusively in Retail domain scoring.';

CREATE TABLE IF NOT EXISTS nighttime_lights (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  geom                  geometry(Polygon, 4326),  -- 500m × 500m grid cell
  city                  text,
  state                 text          DEFAULT 'Gujarat',

  -- Luminosity metrics
  observation_date      date          NOT NULL,
  avg_radiance          numeric(10,4), -- average radiance nW/cm²/sr
  max_radiance          numeric(10,4), -- peak radiance in cell
  lit_area_pct          numeric(5,2),  -- % of cell that is lit (>0 threshold)

  -- Derived indices
  wealth_proxy_index    numeric(5,2),  -- 0–100 normalized index
  electrification_pct   numeric(5,2),  -- estimated % of households with electricity

  -- Change detection
  yoy_change_pct        numeric(6,2),  -- year-over-year radiance change %
  trend                 text           CHECK (trend IN ('growing', 'stable', 'declining')),

  source_name           text          DEFAULT 'nasa_viirs_dnb',
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE nighttime_lights IS
  'VIIRS Day/Night Band radiance data. Used as a Hard Gate filter in Retail (low
   luminosity = no economic activity) and as a "newly electrified cluster" detector
   for Telecom expansion into rural areas.';

CREATE TABLE IF NOT EXISTS rera_projects (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  rera_registration_no  text          UNIQUE,
  project_name          text          NOT NULL,
  developer_name        text,
  geom                  geometry(Point, 4326),  -- project location

  -- Project details
  total_units           integer,      -- total residential units (flats/villas)
  launched_units        integer,      -- units launched for sale
  completed_units       integer,      -- units already completed
  unsold_units          integer,      -- inventory overhang indicator

  -- Timeline
  project_start_date    date,
  expected_completion   date,
  actual_completion     date,         -- null if still under construction
  status                text          CHECK (status IN (
                          'under_construction',
                          'completed',
                          'lapsed',
                          'revoked'
                        )),

  -- Financial
  avg_unit_price_sqft   numeric(8,2), -- ₹ per sq ft (proxy for target income segment)
  price_tier            text          CHECK (price_tier IN (
                          'affordable',   -- < ₹3,000/sqft
                          'mid',          -- ₹3,000–₹6,000/sqft
                          'premium',      -- ₹6,000–₹12,000/sqft
                          'luxury'        -- > ₹12,000/sqft
                        )),

  -- Demand estimation
  projected_population  integer,      -- total_units × avg_household_size (3.5)
  completion_year       smallint,     -- for 1/2/3 year demand forecasting

  city                  text          DEFAULT 'ahmedabad',
  source_name           text          DEFAULT 'rera_gujarat',
  scraped_at            timestamptz   DEFAULT now()
);

COMMENT ON TABLE rera_projects IS
  'RERA Gujarat upcoming residential projects. Critical for Future Readiness scoring in
   Retail — retailers must secure sites BEFORE the population moves in to get lower rents.
   projected_population feeds into the future demand forecast.';

CREATE TABLE IF NOT EXISTS ev_infrastructure (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  asset_type            text          NOT NULL CHECK (asset_type IN (
                          'ac_charger_l1',   -- 3.3 kW slow
                          'ac_charger_l2',   -- 7.2–22 kW fast AC
                          'dc_fast_charger', -- 50–150 kW DC
                          'dc_ultra_fast',   -- 150+ kW (Tata Power, Ather, ChargeZone)
                          'battery_swap',    -- for 2W/3W EVs (Gogoro/Sun Mobility)
                          'ev_subsidy_zone', -- state EV policy geofence polygon
                          'vahan_ev_cluster' -- high EV registration density polygon
                        )),
  operator              text,         -- 'Tata Power', 'Ather Grid', 'ChargeZone', 'ZEON', 'EESL'
  geom                  geometry(Point, 4326),    -- for charger points
  zone_geom             geometry(Polygon, 4326),  -- for subsidy zones / clusters

  -- Charger specifications
  max_power_kw          numeric(6,1),
  num_connectors        smallint,
  connector_types       text[],       -- ['CCS2', 'CHAdeMO', 'Type2', 'Bharat AC-001']
  is_operational        boolean       DEFAULT true,
  is_public             boolean       DEFAULT true,
  fee_per_kwh           numeric(5,2), -- ₹ per kWh

  -- EV adoption metrics (for vahan_ev_cluster type)
  ev_4w_count           integer,      -- 4-wheeler EVs in district
  ev_2w_count           integer,      -- 2-wheeler EVs in district
  ev_3w_count           integer,      -- 3-wheeler EVs (auto-rickshaw + cargo)
  total_vehicles        integer,      -- total registered vehicles (EV + ICE)
  ev_penetration_pct    numeric(5,2), -- EV / total_vehicles × 100

  -- Subsidy zone (for ev_subsidy_zone type)
  subsidy_scheme        text,         -- scheme name
  ev_tariff_per_kwh     numeric(5,2), -- subsidized tariff ₹/kWh
  scheme_valid_until    date,

  source_name           text,         -- 'opencharge_map' | 'vahan_dashboard' | 'state_ev_policy'
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE ev_infrastructure IS
  'EV charging stations (from OpenChargeMap), EV adoption clusters (from Vahan Dashboard),
   and state subsidy geofences. Used for White Space detection (charging deserts),
   competitor mapping, and financial incentive scoring in EV domain.';

CREATE TABLE IF NOT EXISTS aqi_stations (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  station_name          text          NOT NULL,
  station_code          text          UNIQUE,
  geom                  geometry(Point, 4326),
  city                  text,
  state                 text          DEFAULT 'Gujarat',

  -- Real-time readings (updated from API pipeline)
  last_reading_at       timestamptz,
  aqi_value             smallint,     -- 0–500
  aqi_category          text          CHECK (aqi_category IN (
                          'GOOD',           -- 0–50
                          'SATISFACTORY',   -- 51–100
                          'MODERATE',       -- 101–200
                          'POOR',           -- 201–300
                          'VERY_POOR',      -- 301–400
                          'SEVERE'          -- 401–500
                        )),

  -- Pollutant readings (µg/m³)
  pm25_ugm3             numeric(8,2),
  pm10_ugm3             numeric(8,2),
  no2_ugm3              numeric(8,2),
  so2_ugm3              numeric(8,2),
  co_mgm3               numeric(8,2),
  o3_ugm3               numeric(8,2),

  -- Annual averages (for long-term EIA baseline)
  annual_avg_aqi        numeric(5,1),
  annual_avg_pm25       numeric(6,2),
  worst_month           text,         -- month with highest AQI historically

  source_name           text          DEFAULT 'cpcb_data_gov_in',
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE aqi_stations IS
  'CPCB AQI monitoring station data. For Warehouse scoring: SEVERE baseline AQI
   triggers EIA failure risk (Hard Gate). For Retail: contributes to operational
   environment score. Spatial interpolation done in local pipeline.';

CREATE TABLE IF NOT EXISTS wasteland_parcels (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  geom                  geometry(MultiPolygon, 4326) NOT NULL,
  state                 text          DEFAULT 'Gujarat',
  district              text,

  -- NRSC Wasteland Classification
  wasteland_class       text          NOT NULL CHECK (wasteland_class IN (
                          'barren_rocky',
                          'scrub_land',
                          'sandy_area',
                          'salt_affected',
                          'waterlogged',
                          'degraded_land',
                          'mining_area',
                          'industrial_wasteland',
                          'shifting_cultivation'
                        )),
  area_ha               numeric(12,2), -- area in hectares
  suitability_solar     text          CHECK (suitability_solar IN ('HIGH', 'MEDIUM', 'LOW', 'UNSUITABLE')),
  suitability_wind      text          CHECK (suitability_wind IN ('HIGH', 'MEDIUM', 'LOW', 'UNSUITABLE')),

  -- Land ownership
  ownership_type        text          CHECK (ownership_type IN (
                          'government',
                          'revenue_department',
                          'forest_department',
                          'private',
                          'unknown'
                        )),
  acquisition_complexity text         CHECK (acquisition_complexity IN ('EASY', 'MODERATE', 'COMPLEX')),
  -- EASY = Govt revenue wasteland; COMPLEX = Private agricultural conversion

  source_name           text          DEFAULT 'nrsc_wasteland_atlas',
  data_vintage          date,
  ingested_at           timestamptz   DEFAULT now()
);

COMMENT ON TABLE wasteland_parcels IS
  'NRSC Wasteland Atlas v7.0 classification polygons. Renewable Energy scoring uses
   this as a primary Hard Gate — utility solar/wind parks MUST be on non-agricultural,
   non-forest land. High suitability_solar + government ownership = ideal solar park site.';

CREATE TABLE IF NOT EXISTS domain_score_cache (
  id                    uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  h3_index              text          NOT NULL REFERENCES h3_hex_cache(h3_index),
  domain                text          NOT NULL CHECK (domain IN (
                          'retail',
                          'retail_qcommerce',   -- Q-Commerce dark store sub-type
                          'retail_supermarket', -- Large format sub-type
                          'warehouse',
                          'warehouse_ecommerce',
                          'warehouse_exim',
                          'ev_charging',
                          'ev_urban_destination',
                          'ev_highway_fast',
                          'telecom',
                          'telecom_macro',
                          'telecom_5g_small_cell',
                          'renewable_solar',
                          'renewable_wind',
                          'renewable_biomass'
                        )),
  config_id             uuid          REFERENCES scoring_config(id),

  -- Composite score
  composite_score       numeric(5,2),

  -- Domain-specific pillar scores (0–100 each)
  -- RETAIL pillars
  score_demand_wealth       numeric(5,2),  -- Pop density + UPI + nighttime lights
  score_mobility            numeric(5,2),  -- Walk/drive isochrones + OSM routing
  score_market_ecosystem    numeric(5,2),  -- Competitors + anchors + trade licenses
  score_future_proofing     numeric(5,2),  -- RERA projects + VIIRS growth trend

  -- WAREHOUSE pillars
  score_macro_connectivity  numeric(5,2),  -- Port/ICD/DFC proximity
  score_micro_routing       numeric(5,2),  -- HV road access + FASTag congestion
  score_climate_resilience  numeric(5,2),  -- Flood risk + wind hazard
  score_regulatory          numeric(5,2),  -- Industrial zoning + CPCB AQI

  -- EV pillars
  score_ev_demand           numeric(5,2),  -- Vahan EV penetration + MDU deficit
  score_power_infra         numeric(5,2),  -- Substation proximity + load capacity
  score_ev_accessibility    numeric(5,2),  -- Highway proximity + detour penalty
  score_ev_ecosystem        numeric(5,2),  -- Dwell-time amenities + white space

  -- TELECOM pillars
  score_rf_propagation      numeric(5,2),  -- Building heights + terrain elevation
  score_backhaul            numeric(5,2),  -- OFC fiber proximity + BharatNet
  score_market_capacity     numeric(5,2),  -- Population / existing tower ratio
  score_regulatory_struct   numeric(5,2),  -- EMF headroom + aviation zones

  -- RENEWABLE pillars
  score_resource_intensity  numeric(5,2),  -- GHI/DNI or wind speed or hydro flow
  score_grid_evacuation     numeric(5,2),  -- Transmission substation proximity
  score_land_feasibility    numeric(5,2),  -- Wasteland availability + setbacks
  score_micro_potential     numeric(5,2),  -- Rooftop solar (Google Solar API)

  -- Hard gate flags
  threshold_passed          boolean,
  hard_gate_reason          text,          -- null if passed; e.g. 'flood_zone_high' if failed

  computed_at               timestamptz   DEFAULT now(),

  UNIQUE(h3_index, domain, config_id)
);

COMMENT ON TABLE domain_score_cache IS
  'Pre-computed domain-specific pillar scores for every H3 hexagon.
   One row per (h3_index × domain × config_id) combination.
   Refreshed by the local pipeline or by a nightly scheduled task.
   Powers Discovery Mode across all 5 verticals without live computation.';

CREATE INDEX IF NOT EXISTS idx_dsc_domain_score ON domain_score_cache (domain, composite_score DESC);
CREATE INDEX IF NOT EXISTS idx_dsc_h3_domain    ON domain_score_cache (h3_index, domain);

-- ────────────────────────────────────────────────────────────
-- Drop existing restrictive v2.0 weight constraints to allow new domain logic
ALTER TABLE scoring_config DROP CONSTRAINT IF EXISTS scoring_config_weight_demographic_check;
ALTER TABLE scoring_config DROP CONSTRAINT IF EXISTS scoring_config_weight_transport_check;
ALTER TABLE scoring_config DROP CONSTRAINT IF EXISTS scoring_config_weight_poi_check;
ALTER TABLE scoring_config DROP CONSTRAINT IF EXISTS scoring_config_weight_land_use_check;
ALTER TABLE scoring_config DROP CONSTRAINT IF EXISTS scoring_config_weight_environmental_check;

DELETE FROM scoring_config WHERE config_name IN (
  'Retail Supermarket', 
  'Retail Q-Commerce Dark Store', 
  'Warehouse General', 
  'Warehouse E-Commerce Fulfillment', 
  'Warehouse EXIM Hub', 
  'EV Charging Station', 
  'EV Urban Destination Charger', 
  'EV Highway Fast Charger', 
  'Telecom Tower', 
  'Telecom 5G Urban Small Cell', 
  'Renewable Energy Solar', 
  'Renewable Energy Wind', 
  'Renewable Energy Biomass'
);

INSERT INTO scoring_config (config_name, is_default,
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
  'Retail Q-Commerce Dark Store', false,
  -- Q-Commerce: building density (residential MDU) > everything else
  -- Pop density weight boosted; transport (walk isochrone) critical
  0.35, 0.30, 0.20, 0.10, 0.05,
  'inverse', 500,  -- tighter 500m decay for hyper-local
  2000, 80000,     -- must have 80k people within 2km
  3               -- lower competitor cap (market gets saturated fast)
),

-- ────────────────────────────────────────────────────────────
-- WAREHOUSE PROFILES
-- ────────────────────────────────────────────────────────────
(
  'Warehouse General', false,
  0.10, 0.40, 0.10, 0.30, 0.10,
  'linear', 3000, 10000, 5000, 30
),
(
  'Warehouse E-Commerce Fulfillment', false,
  -- E-com: transport (highway) dominates; demographics matter for last-mile density
  0.20, 0.40, 0.05, 0.25, 0.10,
  'linear', 2000, 5000, 20000, 50
),
(
  'Warehouse EXIM Hub', false,
  -- EXIM: transport dominates even more; port/airport proximity = critical
  -- demographics barely matter for pure freight
  0.05, 0.55, 0.05, 0.25, 0.10,
  'linear', 5000, 1000, 1000, 100
),

-- ────────────────────────────────────────────────────────────
-- EV CHARGING PROFILES
-- ────────────────────────────────────────────────────────────
(
  'EV Charging Station', false,
  0.20, 0.35, 0.15, 0.20, 0.10,
  'inverse', 2000, 5000, 20000, 10
),
(
  'EV Urban Destination Charger', false,
  -- Urban: dwell-time amenities (POI/ecosystem) very important
  0.25, 0.20, 0.30, 0.15, 0.10,
  'inverse', 1000, 3000, 50000, 15
),
(
  'EV Highway Fast Charger', false,
  -- Highway: transport connectivity is everything
  0.10, 0.55, 0.10, 0.15, 0.10,
  'inverse', 5000, 500, 500, 5  -- low pop threshold (highway locations are sparse)
),

-- ────────────────────────────────────────────────────────────
-- TELECOM PROFILES
-- ────────────────────────────────────────────────────────────
(
  'Telecom Tower', false,
  0.15, 0.30, 0.10, 0.35, 0.10,
  'gaussian', 1500, 2000, 10000, 20
),
(
  'Telecom 5G Urban Small Cell', false,
  -- 5G small cell: fiber backhaul (land_use proxy) + ultra-dense pop
  0.30, 0.15, 0.05, 0.45, 0.05,
  'inverse', 200,  -- very tight decay — small cell serves 200m radius
  500, 100000, 50  -- dense urban only
),

-- ────────────────────────────────────────────────────────────
-- RENEWABLE ENERGY PROFILES
-- ────────────────────────────────────────────────────────────
(
  'Renewable Energy Solar', false,
  -- Solar: land use (wasteland + zoning) + environmental (irradiance proxy) dominate
  -- Demographics irrelevant; transport matters for grid evacuation
  0.05, 0.20, 0.05, 0.40, 0.30,
  'linear', 10000, 1000, 100, 100  -- near-zero population required (wasteland)
),
(
  'Renewable Energy Wind', false,
  -- Wind: environmental (wind atlas) dominates
  0.05, 0.20, 0.05, 0.30, 0.40,
  'linear', 15000, 1000, 100, 100
),
(
  'Renewable Energy Biomass', false,
  -- Biomass: demographic (agricultural output area) + transport (feedstock logistics)
  0.30, 0.35, 0.05, 0.25, 0.05,
  'linear', 20000, 5000, 10000, 50
);

-- Stored in scoring_config as a JSONB column (add to existing table)
ALTER TABLE scoring_config ADD COLUMN IF NOT EXISTS hard_gates jsonb;

-- Example hard_gate definitions
UPDATE scoring_config SET hard_gates = '{
  "flood_zone_high":          {"condition": "flood_zone_level = HIGH_RISK",   "cap": 5},
  "green_belt_zone":          {"condition": "zone_type = Green-Belt",          "cap": 0},
  "emf_saturated":            {"condition": "emf_headroom_pct < 5",            "cap": 0},
  "no_industrial_zoning":     {"condition": "zone_type NOT IN (Industrial)",   "cap": 10},
  "fiber_too_far":            {"condition": "nearest_ofc_m > 500",             "cap": 20},
  "substation_too_far":       {"condition": "substation_dist_m > 3000",        "cap": 15},
  "aqi_severe":               {"condition": "annual_avg_aqi > 300",            "cap": 10}
}' WHERE config_name IN ('Telecom 5G Urban Small Cell', 'EV Highway Fast Charger');

CREATE TABLE IF NOT EXISTS weather_observations (
  id                uuid          PRIMARY KEY DEFAULT gen_random_uuid(),
  city              text          NOT NULL,
  observation_time  timestamptz   NOT NULL,
  wind_speed_ms     numeric(5,2),
  wind_deg          integer,
  temperature_k     numeric(6,2),
  humidity_pct      integer,
  source_name       text          DEFAULT 'openweather',
  ingested_at       timestamptz   DEFAULT now()
);

COMMENT ON TABLE weather_observations IS
  'Current weather observations (wind, temperature, humidity) from OpenWeather API. Used for Renewable Energy wind scoring and Retail climate impact.';
