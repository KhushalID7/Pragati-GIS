from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import asyncpg


DOMAIN_CONFIG_CANDIDATES = {
    'retail': ['Retail Supermarket', 'Retail Q-Commerce Dark Store'],
    'warehouse': ['Warehouse / Logistics', 'Warehouse General'],
    'ev': ['EV Charging Station', 'EV Urban Destination Charger'],
    'telecom': ['Telecom Tower', 'Telecom 5G Urban Small Cell'],
    'renewable': ['Renewable Energy Solar', 'Renewable Energy Wind'],
}

DEFAULT_WEIGHTS = {
    'retail': {
        'weight_demographic': 0.30,
        'weight_transport': 0.25,
        'weight_poi': 0.20,
        'weight_land_use': 0.15,
        'weight_environmental': 0.10,
    },
    'warehouse': {
        'weight_demographic': 0.10,
        'weight_transport': 0.40,
        'weight_poi': 0.10,
        'weight_land_use': 0.30,
        'weight_environmental': 0.10,
    },
    'ev': {
        'weight_demographic': 0.20,
        'weight_transport': 0.35,
        'weight_poi': 0.15,
        'weight_land_use': 0.20,
        'weight_environmental': 0.10,
    },
    'telecom': {
        'weight_demographic': 0.15,
        'weight_transport': 0.30,
        'weight_poi': 0.10,
        'weight_land_use': 0.35,
        'weight_environmental': 0.10,
    },
    'renewable': {
        'weight_demographic': 0.05,
        'weight_transport': 0.20,
        'weight_poi': 0.05,
        'weight_land_use': 0.40,
        'weight_environmental': 0.30,
    },
}

DOMAIN_CACHE_NAMES = {
    'retail': 'retail',
    'warehouse': 'warehouse',
    'ev': 'ev_charging',
    'telecom': 'telecom',
    'renewable': 'renewable_solar',
}

TTL_BY_DOMAIN_DAYS = {
    'retail': 14,
    'warehouse': 14,
    'ev': 7,
    'telecom': 7,
    'renewable': 30,
}


class DomainScoringService:
    def _norm(self, value: float, lower: float, upper: float) -> float:
        if upper <= lower:
            return 0.0
        return max(0.0, min(1.0, (value - lower) / (upper - lower)))

    def _clamp100(self, value: float) -> float:
        return max(0.0, min(100.0, value))

    async def _fetchrow_safe(self, conn: asyncpg.Connection, query: str, *args: Any) -> Optional[asyncpg.Record]:
        try:
            return await conn.fetchrow(query, *args)
        except asyncpg.PostgresError:
            return None

    async def _fetch_safe(self, conn: asyncpg.Connection, query: str, *args: Any) -> List[asyncpg.Record]:
        try:
            return await conn.fetch(query, *args)
        except asyncpg.PostgresError:
            return []

    async def _resolve_profile(self, conn: asyncpg.Connection, domain: str) -> Tuple[Dict[str, float], Optional[str], Optional[str]]:
        candidates = DOMAIN_CONFIG_CANDIDATES.get(domain, [])
        for name in candidates:
            row = await self._fetchrow_safe(conn, 'SELECT id, * FROM scoring_config WHERE config_name = $1 LIMIT 1', name)
            if row:
                return {
                    'weight_demographic': float(row['weight_demographic']),
                    'weight_transport': float(row['weight_transport']),
                    'weight_poi': float(row['weight_poi']),
                    'weight_land_use': float(row['weight_land_use']),
                    'weight_environmental': float(row['weight_environmental']),
                }, str(row['id']), str(row['config_name'])
        return DEFAULT_WEIGHTS[domain], None, None

    async def _get_scoped_hexes(self, conn: asyncpg.Connection, lat: float, lng: float, radius_m: int) -> List[str]:
        rows = await self._fetch_safe(
            conn,
            """
            SELECT h3_index
            FROM h3_hex_cache
            WHERE ST_DWithin(
                center_geom::geography,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                $3
            )
            """,
            lng,
            lat,
            radius_m,
        )
        return [str(r['h3_index']) for r in rows]

    async def _get_cached_score(
        self,
        conn: asyncpg.Connection,
        hexes: List[str],
        domain: str,
    ) -> Optional[Dict[str, Any]]:
        if not hexes:
            return None
        cache_domain = DOMAIN_CACHE_NAMES.get(domain)
        if not cache_domain:
            return None
        row = await self._fetchrow_safe(
            conn,
            """
            SELECT h3_index, composite_score, score_demographic, score_transport, score_poi,
                   score_land_use, score_environmental, computed_at
            FROM domain_score_cache
            WHERE h3_index = ANY($1::text[])
              AND domain = $2
            ORDER BY computed_at DESC
            LIMIT 1
            """,
            hexes,
            cache_domain,
        )
        if not row:
            return None

        computed_at = row.get('computed_at')
        if not computed_at:
            return None
        max_age = timedelta(days=TTL_BY_DOMAIN_DAYS.get(domain, 14))
        if datetime.now(timezone.utc) - computed_at > max_age:
            return None

        return {
            'h3_index': row['h3_index'],
            'composite_score': float(row['composite_score'] or 0),
            'layers': {
                'demographic': float(row['score_demographic'] or 0),
                'transport': float(row['score_transport'] or 0),
                'poi': float(row['score_poi'] or 0),
                'land_use': float(row['score_land_use'] or 0),
                'environmental': float(row['score_environmental'] or 0),
            },
        }

    async def _upsert_cache(
        self,
        conn: asyncpg.Connection,
        h3_index: Optional[str],
        domain: str,
        config_id: Optional[str],
        layers: Dict[str, float],
        composite_score: float,
    ) -> None:
        if not h3_index or not config_id:
            return
        cache_domain = DOMAIN_CACHE_NAMES.get(domain)
        if not cache_domain:
            return
        try:
            await conn.execute(
                """
                INSERT INTO domain_score_cache (
                    h3_index, domain, config_id, composite_score,
                    score_demographic, score_transport, score_poi,
                    score_land_use, score_environmental, threshold_passed, computed_at
                ) VALUES (
                    $1, $2, $3::uuid, $4,
                    $5, $6, $7, $8, $9, $10, now()
                )
                ON CONFLICT (h3_index, domain, config_id)
                DO UPDATE SET
                    composite_score = EXCLUDED.composite_score,
                    score_demographic = EXCLUDED.score_demographic,
                    score_transport = EXCLUDED.score_transport,
                    score_poi = EXCLUDED.score_poi,
                    score_land_use = EXCLUDED.score_land_use,
                    score_environmental = EXCLUDED.score_environmental,
                    threshold_passed = EXCLUDED.threshold_passed,
                    computed_at = now()
                """,
                h3_index,
                cache_domain,
                config_id,
                composite_score,
                layers['demographic'],
                layers['transport'],
                layers['poi'],
                layers['land_use'],
                layers['environmental'],
                composite_score >= 50,
            )
        except asyncpg.PostgresError:
            return

    async def _collect_common_metrics(
        self,
        conn: asyncpg.Connection,
        lat: float,
        lng: float,
        radius_m: int,
    ) -> Dict[str, Any]:
        metrics: Dict[str, Any] = {}

        h3_row = await self._fetchrow_safe(
            conn,
            """
            SELECT AVG(score_demographic) AS demographic,
                   AVG(score_transport) AS transport,
                   AVG(score_poi) AS poi,
                   AVG(score_land_use) AS land_use,
                   AVG(score_environmental) AS environmental,
                   AVG(score_future_growth) AS growth
            FROM h3_hex_cache
            WHERE ST_DWithin(
                center_geom::geography,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                $3
            )
            """,
            lng,
            lat,
            radius_m,
        )
        if h3_row:
            metrics['h3'] = {
                'demographic': float(h3_row['demographic']) if h3_row['demographic'] is not None else None,
                'transport': float(h3_row['transport']) if h3_row['transport'] is not None else None,
                'poi': float(h3_row['poi']) if h3_row['poi'] is not None else None,
                'land_use': float(h3_row['land_use']) if h3_row['land_use'] is not None else None,
                'environmental': float(h3_row['environmental']) if h3_row['environmental'] is not None else None,
                'growth': float(h3_row['growth']) if h3_row['growth'] is not None else None,
            }

        poi_row = await self._fetchrow_safe(
            conn,
            """
            SELECT
                COUNT(*) FILTER (WHERE poi_type = 'competitor') AS competitors,
                COUNT(*) FILTER (WHERE poi_type = 'anchor') AS anchors
            FROM points_of_interest
            WHERE ST_DWithin(
                geom::geography,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                $3
            )
            """,
            lng,
            lat,
            radius_m,
        )
        if poi_row:
            metrics['pois'] = {
                'competitors': int(poi_row['competitors'] or 0),
                'anchors': int(poi_row['anchors'] or 0),
            }

        weather_row = await self._fetchrow_safe(
            conn,
            """
            SELECT wind_speed_ms
            FROM weather_observations
            ORDER BY observation_time DESC
            LIMIT 1
            """,
        )
        if weather_row:
            metrics['weather'] = {
                'wind_speed_ms': float(weather_row['wind_speed_ms'] or 0),
            }

        aqi_row = await self._fetchrow_safe(
            conn,
            """
            SELECT AVG(aqi_value) AS avg_aqi
            FROM aqi_stations
            WHERE ST_DWithin(
                geom::geography,
                ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                $3
            )
            """,
            lng,
            lat,
            radius_m,
        )
        if aqi_row:
            metrics['aqi'] = {
                'avg_aqi': float(aqi_row['avg_aqi']) if aqi_row['avg_aqi'] is not None else None,
            }

        return metrics

    def _score_layers(self, domain: str, metrics: Dict[str, Any]) -> Tuple[Dict[str, float], Dict[str, Any], List[str]]:
        missing: List[str] = []
        breakdown: Dict[str, Any] = {}

        h3 = metrics.get('h3', {})
        pois = metrics.get('pois', {})

        demographic = h3.get('demographic')
        if demographic is None:
            missing.append('demographic')
            demographic_score = 40.0
        else:
            demographic_score = self._clamp100(float(demographic))

        transport = h3.get('transport')
        if transport is None:
            missing.append('transport')
            transport_score = 40.0
        else:
            transport_score = self._clamp100(float(transport))

        competitors = float(pois.get('competitors', 0))
        anchors = float(pois.get('anchors', 0))
        poi_score = self._clamp100(50.0 + anchors * 10.0 - competitors * 8.0)
        if not metrics.get('pois'):
            missing.append('poi')
            poi_score = 50.0

        if domain == 'retail':
            retail_signal = anchors * 8.0 + self._norm(max(0.0, 6.0 - competitors), 0, 6) * 40.0
            land_use_score = self._clamp100(45.0 + retail_signal)
        elif domain == 'warehouse':
            freight_count = float(metrics.get('freight', {}).get('count', 0))
            land_use_score = self._clamp100(35.0 + self._norm(freight_count, 0, 25) * 65.0)
            if not metrics.get('freight'):
                missing.append('freight_nodes')
        elif domain == 'ev':
            chargers = float(metrics.get('ev', {}).get('chargers', 0))
            avg_power = float(metrics.get('ev', {}).get('avg_power_kw', 0))
            grid_points = float(metrics.get('power', {}).get('count', 0))
            land_use_score = self._clamp100(25.0 + self._norm(chargers, 0, 20) * 35.0 + self._norm(avg_power, 0, 150) * 20.0 + self._norm(grid_points, 0, 10) * 20.0)
            if not metrics.get('power'):
                missing.append('power_infrastructure')
        elif domain == 'telecom':
            towers = float(metrics.get('telecom', {}).get('count', 0))
            # Lower existing tower density implies better white-space opportunity.
            land_use_score = self._clamp100(30.0 + self._norm(max(0.0, 20.0 - towers), 0, 20) * 70.0)
            if not metrics.get('telecom'):
                missing.append('telecom_infrastructure')
        else:  # renewable
            resources = float(metrics.get('renewable', {}).get('count', 0))
            wind_speed = float(metrics.get('weather', {}).get('wind_speed_ms', 0))
            land_use_score = self._clamp100(20.0 + self._norm(resources, 0, 10) * 50.0 + self._norm(wind_speed, 0, 12) * 30.0)
            if not metrics.get('renewable'):
                missing.append('renewable_resources')

        avg_aqi = metrics.get('aqi', {}).get('avg_aqi')
        if avg_aqi is None:
            environmental_score = h3.get('environmental') if h3.get('environmental') is not None else 50.0
            if h3.get('environmental') is None:
                missing.append('environmental')
        else:
            environmental_score = self._clamp100(100.0 - self._norm(avg_aqi, 0, 400) * 100.0)

        environmental_score = self._clamp100(environmental_score)

        layers = {
            'demographic': self._clamp100(demographic_score),
            'transport': self._clamp100(transport_score),
            'poi': self._clamp100(poi_score),
            'land_use': self._clamp100(land_use_score),
            'environmental': self._clamp100(environmental_score),
        }

        breakdown['common'] = {
            'competitors': int(competitors),
            'anchors': int(anchors),
            'avg_aqi': avg_aqi,
        }
        breakdown['domain_metrics'] = {
            'domain': domain,
            'raw': metrics,
        }
        return layers, breakdown, sorted(set(missing))

    async def _collect_domain_metrics(
        self,
        conn: asyncpg.Connection,
        domain: str,
        lat: float,
        lng: float,
        radius_m: int,
    ) -> Dict[str, Any]:
        metrics = await self._collect_common_metrics(conn, lat, lng, radius_m)

        if domain == 'warehouse':
            row = await self._fetchrow_safe(
                conn,
                """
                SELECT COUNT(*) AS count
                FROM freight_nodes
                WHERE (
                    geom IS NOT NULL AND ST_DWithin(
                        geom::geography,
                        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                        $3
                    )
                )
                OR (
                    corridor_geom IS NOT NULL AND ST_DWithin(
                        corridor_geom::geography,
                        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                        $3
                    )
                )
                """,
                lng,
                lat,
                radius_m,
            )
            if row:
                metrics['freight'] = {'count': int(row['count'] or 0)}

        if domain == 'ev':
            row = await self._fetchrow_safe(
                conn,
                """
                SELECT COUNT(*) AS chargers, AVG(max_power_kw) AS avg_power_kw
                FROM ev_infrastructure
                WHERE geom IS NOT NULL
                  AND ST_DWithin(
                    geom::geography,
                    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                    $3
                  )
                """,
                lng,
                lat,
                radius_m,
            )
            if row:
                metrics['ev'] = {
                    'chargers': int(row['chargers'] or 0),
                    'avg_power_kw': float(row['avg_power_kw'] or 0),
                }

            power_row = await self._fetchrow_safe(
                conn,
                """
                SELECT COUNT(*) AS count
                FROM power_infrastructure
                WHERE geom IS NOT NULL
                  AND ST_DWithin(
                    geom::geography,
                    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                    $3
                  )
                """,
                lng,
                lat,
                radius_m,
            )
            if power_row:
                metrics['power'] = {'count': int(power_row['count'] or 0)}

        if domain == 'telecom':
            row = await self._fetchrow_safe(
                conn,
                """
                SELECT COUNT(*) AS count
                FROM telecom_infrastructure
                WHERE geom IS NOT NULL
                  AND ST_DWithin(
                    geom::geography,
                    ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                    $3
                  )
                """,
                lng,
                lat,
                radius_m,
            )
            if row:
                metrics['telecom'] = {'count': int(row['count'] or 0)}

        if domain == 'renewable':
            row = await self._fetchrow_safe(
                conn,
                """
                SELECT COUNT(*) AS count
                FROM renewable_resources
                WHERE (
                    geom IS NOT NULL AND ST_DWithin(
                        geom::geography,
                        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                        $3
                    )
                )
                OR (
                    line_geom IS NOT NULL AND ST_DWithin(
                        line_geom::geography,
                        ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography,
                        $3
                    )
                )
                """,
                lng,
                lat,
                radius_m,
            )
            if row:
                metrics['renewable'] = {'count': int(row['count'] or 0)}

        return metrics

    def _recommendation(self, score: float, confidence: float) -> Tuple[bool, str]:
        advisory = confidence < 60.0
        if score >= 75 and confidence >= 60:
            return advisory, 'Strong candidate area for this domain. Prioritize field validation.'
        if score >= 55:
            return advisory, 'Moderate suitability. Validate constraints and compare nearby alternatives.'
        return advisory, 'Low suitability with current data. Consider expanding radius or alternate sites.'

    async def evaluate(
        self,
        conn: asyncpg.Connection,
        domain: str,
        lat: float,
        lng: float,
        radius_m: int,
        use_cache: bool,
    ) -> Dict[str, Any]:
        if domain not in DEFAULT_WEIGHTS:
            raise ValueError('Unsupported domain')

        weights, config_id, profile_name = await self._resolve_profile(conn, domain)
        scoped_hexes = await self._get_scoped_hexes(conn, lat, lng, radius_m)

        if use_cache:
            cached = await self._get_cached_score(conn, scoped_hexes, domain)
            if cached:
                confidence = 80.0 if scoped_hexes else 40.0
                advisory, recommendation = self._recommendation(cached['composite_score'], confidence)
                return {
                    'domain': domain,
                    'profile': profile_name,
                    'composite_score': round(cached['composite_score'], 2),
                    'confidence_score': confidence,
                    'advisory': advisory,
                    'factors': cached['layers'],
                    'factor_breakdown': {'source': 'domain_score_cache'},
                    'missing_factors': [],
                    'scoped_hexes': len(scoped_hexes),
                    'used_cache': True,
                    'recommendation': recommendation,
                }

        metrics = await self._collect_domain_metrics(conn, domain, lat, lng, radius_m)
        layers, breakdown, missing_factors = self._score_layers(domain, metrics)

        weighted = (
            layers['demographic'] * weights['weight_demographic']
            + layers['transport'] * weights['weight_transport']
            + layers['poi'] * weights['weight_poi']
            + layers['land_use'] * weights['weight_land_use']
            + layers['environmental'] * weights['weight_environmental']
        )

        total_factors = 7.0
        available_factors = total_factors - float(len(missing_factors))
        completeness = max(0.0, available_factors / total_factors)
        confidence = round(completeness * 100.0, 2)
        missing_penalty = (1.0 - completeness) * 20.0
        composite_score = self._clamp100(weighted - missing_penalty)

        advisory, recommendation = self._recommendation(composite_score, confidence)

        best_hex = scoped_hexes[0] if scoped_hexes else None
        await self._upsert_cache(conn, best_hex, domain, config_id, layers, composite_score)

        return {
            'domain': domain,
            'profile': profile_name,
            'composite_score': round(composite_score, 2),
            'confidence_score': confidence,
            'advisory': advisory,
            'factors': {k: round(v, 2) for k, v in layers.items()},
            'factor_breakdown': {
                'weights': weights,
                'weighted_sum': round(weighted, 2),
                'missing_penalty': round(missing_penalty, 2),
                **breakdown,
            },
            'missing_factors': missing_factors,
            'scoped_hexes': len(scoped_hexes),
            'used_cache': False,
            'recommendation': recommendation,
        }
domain_scoring_service = DomainScoringService()
