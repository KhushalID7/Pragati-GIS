from typing import Any, Dict, List

import asyncpg
from fastapi import APIRouter, Depends, HTTPException, status

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.models.schemas import (
    DomainComparisonRequest,
    DomainEvaluationRequest,
    DomainEvaluationResponse,
)
from app.services.domain_scoring_service import domain_scoring_service

router = APIRouter()


def _assert_company_role(current_user: Dict[str, Any]) -> str:
    if current_user.get('role') != 'company':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail='Access restricted to companies only',
        )
    return str(current_user.get('sub'))


@router.post('/evaluate-domain', response_model=DomainEvaluationResponse)
async def evaluate_domain(
    request: DomainEvaluationRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _assert_company_role(current_user)
    domain = request.domain.strip().lower()

    async with pool.acquire() as conn:
        try:
            result = await domain_scoring_service.evaluate(
                conn=conn,
                domain=domain,
                lat=request.latitude,
                lng=request.longitude,
                radius_m=request.radius_m,
                use_cache=request.use_cache,
            )
        except ValueError as exc:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=str(exc)) from exc

        try:
            await conn.execute(
                """
                INSERT INTO analysis_sessions
                (user_id, origin_lat, origin_lng, custom_weights_used, composite_score, threshold_passed, radius_m)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                """,
                user_id,
                request.latitude,
                request.longitude,
                False,
                result['composite_score'],
                result['composite_score'] >= 50,
                request.radius_m,
            )
        except asyncpg.PostgresError:
            pass

    return result


@router.post('/compare-domains')
async def compare_domains(
    request: DomainComparisonRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _assert_company_role(current_user)
    requested_domains = [d.strip().lower() for d in request.domains]

    results: List[Dict[str, Any]] = []
    async with pool.acquire() as conn:
        for domain in requested_domains:
            try:
                scored = await domain_scoring_service.evaluate(
                    conn=conn,
                    domain=domain,
                    lat=request.latitude,
                    lng=request.longitude,
                    radius_m=request.radius_m,
                    use_cache=request.use_cache,
                )
            except ValueError:
                continue
            results.append(scored)

        if not results:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail='No valid domains provided. Use retail, warehouse, ev, telecom, renewable.',
            )

        results.sort(key=lambda item: (item['composite_score'], item['confidence_score']), reverse=True)

        try:
            await conn.execute(
                """
                INSERT INTO discovery_sessions
                (user_id, anchor_lat, anchor_lng, radius_m, category, total_hexes_evaluated, top_score, avg_score)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                """,
                user_id,
                request.latitude,
                request.longitude,
                request.radius_m,
                'multi-domain-compare',
                max(r.get('scoped_hexes', 0) for r in results),
                max(r.get('composite_score', 0) for r in results),
                sum(r.get('composite_score', 0) for r in results) / len(results),
            )
        except asyncpg.PostgresError:
            pass

    return {
        'latitude': request.latitude,
        'longitude': request.longitude,
        'radius_m': request.radius_m,
        'ranked_domains': results,
    }


@router.get('/domain-profiles')
async def get_domain_profiles(
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    _assert_company_role(current_user)
    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            SELECT id, config_name, is_default,
                   weight_demographic, weight_transport, weight_poi,
                   weight_land_use, weight_environmental, decay_function,
                   decay_bandwidth_m, min_population_radius_m, min_population_threshold,
                   competitor_density_cap
            FROM scoring_config
            ORDER BY is_default DESC, config_name ASC
            """
        )

    return {
        'profiles': [dict(row) for row in rows],
        'supported_domains': ['retail', 'warehouse', 'ev', 'telecom', 'renewable'],
    }
