CREATE TABLE isochrone_cache (
  id                    uuid              PRIMARY KEY DEFAULT gen_random_uuid(),
  origin_geom           geometry(Point, 4326) NOT NULL,
  mode                  text              NOT NULL CHECK (mode IN (
                          'driving-car', 'foot-walking', 'cycling-regular'
                        )),
  interval_minutes      integer           NOT NULL,
  isochrone_geom        geometry(Polygon, 4326),
  api_source            text              CHECK (api_source IN ('openrouteservice', 'graphhopper')),
  catchment_population  integer,
  computed_at           timestamptz       DEFAULT now(),
  expires_at            timestamptz       DEFAULT (now() + INTERVAL '7 days')
);
