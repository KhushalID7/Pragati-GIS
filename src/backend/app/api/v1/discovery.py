from fastapi import APIRouter, Depends, HTTPException, status
from typing import Dict, Any
import asyncpg

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.models.schemas import DiscoverZonesRequest

router = APIRouter()

@router.post("/discover-zones")
async def discover_zones(
    request: DiscoverZonesRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    user_id = current_user.get("sub")
    if current_user.get("role") != "company":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to companies only"
        )

    try:
        async with pool.acquire() as conn:
            # Load scoring profile
            config_row = await conn.fetchrow(
                "SELECT * FROM scoring_config WHERE config_name = $1", 
                request.category
            )
            
            if not config_row:
                pass # Use fallback below

            # Mocking the large batched CTE query for discovering zones
            try:
                await conn.execute(
                    """
                    INSERT INTO discovery_sessions 
                    (user_id, anchor_lat, anchor_lng, radius_m, category, future_readiness_used)
                    VALUES ($1, $2, $3, $4, $5, $6)
                    """,
                    user_id, request.latitude, request.longitude, request.radius_m, 
                    request.category, request.include_future_readiness
                )
            except asyncpg.PostgresError:
                pass
    except Exception:
        # Connection reset or DB unavailable, proceed with dummy coordinates
        pass

    # Dummy GeoJSON response for now
    # Dummy GeoJSON response
    import math
    features = []
    
    # Generate 19 hexagon-like polygons to simulate a cluster map
    hex_size = 0.005  # degrees roughly ~500m
    
    # Simple grid pattern (rings)
    coords = [(0, 0)]
    for angle in range(6):
        a = angle * math.pi / 3
        coords.append((math.cos(a) * hex_size * 2, math.sin(a) * hex_size * 2))
        coords.append((math.cos(a) * hex_size * 4, math.sin(a) * hex_size * 4))
        # fill gaps
        a2 = a + math.pi / 6
        coords.append((math.cos(a2) * hex_size * 3.46, math.sin(a2) * hex_size * 3.46))

    import random
    for i, offset in enumerate(coords):
        c_lng = request.longitude + offset[0]
        c_lat = request.latitude + offset[1]
        
        # Hex shape points
        hex_points = []
        for j in range(7):
            h_angle = j * math.pi / 3
            h_lng = c_lng + math.cos(h_angle) * hex_size
            h_lat = c_lat + math.sin(h_angle) * hex_size
            hex_points.append([h_lng, h_lat])
            
        score = 45 + random.random() * 55 # 45 to 100
        # Make the center always the highest for demo
        if i == 0: score = 98.0
            
        features.append({
            "type": "Feature",
            "properties": {
                "composite_score": score,
                "optimal_selection": score > 90
            },
            "geometry": {
                "type": "Polygon",
                "coordinates": [hex_points]
            }
        })

    return {
        "type": "FeatureCollection",
        "metadata": {
            "total_hexes_evaluated": 250,
            "optimal_hexes_count": sum(1 for f in features if f["properties"]["optimal_selection"]),
            "top_score": max(f["properties"]["composite_score"] for f in features),
            "avg_score": sum(f["properties"]["composite_score"] for f in features) / len(features)
        },
        "features": features

    }
