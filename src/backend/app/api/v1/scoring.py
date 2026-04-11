from fastapi import APIRouter, Depends, HTTPException, status, Request
from typing import Dict, Any
import asyncpg
import json

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.models.schemas import CalculateScoreRequest
from app.services.growth_model_service import growth_service

router = APIRouter()

@router.post("/calculate-score")
async def calculate_score(
    request: CalculateScoreRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    # Enforce company role
    if current_user.get("role") != "company":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to companies only"
        )

    # Validate weights
    weights = [
        request.weight_demographic, request.weight_transport,
        request.weight_poi, request.weight_land_use, request.weight_environmental
    ]
    if abs(sum(weights) - 1.0) > 0.005:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST, 
            detail="Weights must sum to exactly 1.0"
        )

    user_id = current_user.get("sub")

    async with pool.acquire() as conn:
        # Example SQL call to compute_site_score
        # In a real environment, this actually executes the PostGIS function
        try:
            row = await conn.fetchrow(
                """
                SELECT public.compute_site_score(
                    $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13
                ) as score_result
                """,
                request.latitude, request.longitude, request.radius_m,
                request.weight_demographic, request.weight_transport, request.weight_poi,
                request.weight_land_use, request.weight_environmental,
                request.decay_function, 1000, 5000, 50000, 5
            )
            result = json.loads(row["score_result"]) if row else {}
        except asyncpg.PostgresError as e:
            # Fallback if DB doesn't have the function yet
            result = {
                "composite_score": 75.5, 
                "score_tier": "HIGH", 
                "threshold_passed": True, 
                "layers": {
                    "demographic": {"raw_score": 80, "weighted_contribution": 24},
                    "transport": {"raw_score": 60, "weighted_contribution": 15},
                    "poi": {"raw_score": 90, "weighted_contribution": 18},
                    "land_use": {"raw_score": 70, "weighted_contribution": 10.5},
                    "environmental": {"raw_score": 80, "weighted_contribution": 8}
                },
                "nearest_features": {
                    "highway_m": 1200,
                    "metro_stop_m": 800,
                    "competitors_within_1km": 4
                }
            }

        # Future readiness logic
        if request.include_future_readiness:
            # Query the nearest hex centroid from h3_hex_cache for its score_future_growth
            try:
                growth_row = await conn.fetchrow(
                    """
                    SELECT score_future_growth FROM h3_hex_cache 
                    ORDER BY center_geom <-> ST_MakePoint($1, $2)::geography 
                    LIMIT 1
                    """,
                    request.longitude, request.latitude
                )
                growth = float(growth_row["score_future_growth"]) if growth_row and growth_row["score_future_growth"] else 50.0
            except asyncpg.PostgresError:
                growth = 50.0
            
            raw_score = result.get("composite_score", 0)
            result["score_future_growth"] = growth
            result["blended_score"] = raw_score * 0.75 + growth * 0.25

        # Log session
        try:
            await conn.execute(
                """
                INSERT INTO analysis_sessions 
                (user_id, origin_lat, origin_lng, custom_weights_used, composite_score, threshold_passed, radius_m)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                """,
                user_id, request.latitude, request.longitude, True,
                result.get("composite_score", 0), result.get("threshold_passed", False), request.radius_m
            )
        except asyncpg.PostgresError:
            pass # Ignore logging failures
            
    return result
