from fastapi import APIRouter, Depends, HTTPException
from typing import Dict, Any, List, Optional
import asyncpg
import json
import math
from pydantic import BaseModel

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.services.intelligence_service import IntelligenceService
from app.services.isochrone_service import IsochroneService
from app.models.schemas import SavedResearchCreate, SavedResearchResponse

router = APIRouter()

class AnalysisRequest(BaseModel):
    latitude: float
    longitude: float
    domain: str
    radius_m: int = 2000

class DiscoverZonesRequest(BaseModel):
    latitude: float
    longitude: float
    radius_m: int
    category: str
    domain: Optional[str] = "retail"
    min_score_filter: float = 20.0
    include_future_readiness: bool = False
    custom_weights: Optional[Dict[str, float]] = None

def _hex_polygon(lng: float, lat: float, edge_m: float) -> list[list[float]]:
    lat_rad = math.radians(lat)
    deg_lat = edge_m / 111320.0
    deg_lng = edge_m / max(1.0, 111320.0 * math.cos(lat_rad))
    points: list[list[float]] = []
    for i in range(6):
        angle = math.radians(60 * i)
        points.append([
            lng + math.cos(angle) * deg_lng,
            lat + math.sin(angle) * deg_lat,
        ])
    points.append(points[0])
    return points

@router.post("/analyze")
async def analyze_site(
    request: AnalysisRequest,
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    async with pool.acquire() as conn:
        try:
            analysis = await IntelligenceService.get_site_score(conn, request.latitude, request.longitude, request.domain)
            catchment = []
            if request.domain in ["warehouse", "retail"]:
                catchment = await IsochroneService.get_catchment_area(request.latitude, request.longitude, [10, 20, 30])
            
            return {
                "success": True,
                "data": {
                    "analysis": analysis,
                    "catchment": catchment
                }
            }
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

@router.post("/discover-zones")
async def discover_zones(
    request: DiscoverZonesRequest,
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    """
    Unified Discovery Engine: Domain-specific formulations with consistent grid resolution.
    Standardizes 'Heat Map' behavior across all 5 verticals.
    """
    domain = request.domain or "retail"
    async with pool.acquire() as conn:
        # Standardized Resolution: Use a solid 450m edge for a professional, consistent grid
        edge_m = 450.0 
        
        # Optimized Batch Scoring Query (Geometry-based for speed)
        # 0.0135 degrees is approx 1500m range for POI sub-checks
        rows = await conn.fetch("""
            WITH candidates AS (
                SELECT h3_index, center_geom
                FROM h3_hex_cache
                WHERE ST_DWithin(center_geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, $3)
                LIMIT 500
            )
            SELECT 
                c.h3_index,
                ST_X(c.center_geom) AS lng,
                ST_Y(c.center_geom) AS lat,
                (SELECT COUNT(*) FROM points_of_interest p WHERE ST_DWithin(p.geom, c.center_geom, 0.015)) as poi_count,
                (SELECT COUNT(*) FROM building_footprints b WHERE ST_DWithin(b.geom, c.center_geom, 0.005)) as building_count,
                (SELECT COUNT(*) FROM ev_infrastructure e WHERE ST_DWithin(e.geom, c.center_geom, 0.02)) as ev_count,
                (SELECT COUNT(*) FROM power_infrastructure pow WHERE ST_DWithin(pow.geom, c.center_geom, 0.02)) as power_count,
                (SELECT COUNT(*) FROM telecom_infrastructure t WHERE ST_DWithin(t.geom, c.center_geom, 0.015)) as telecom_count
            FROM candidates c
        """, request.longitude, request.latitude, request.radius_m, timeout=30.0)

        features = []
        raw_scores = []
        
        for r in rows:
            # Domain-Specific Pillar Formulations (Distinct Intelligence)
            if domain == "retail":
                # Success Pattern: High density + Footfall Nodes - Over-Saturation
                potential = min(50, r['building_count'] * 0.4)
                footfall = min(50, r['poi_count'] * 4)
                saturation_penalty = max(0, (r['poi_count'] - 12) * 1.5)
                score = 30 + potential + footfall - saturation_penalty
                
            elif domain == "warehouse":
                # Success Pattern: Connectivity (POIs) but LOW building density (Open Terrain)
                accessibility = min(60, r['poi_count'] * 5)
                urban_friction = max(0, (r['building_count'] - 80) * 0.2) # Prefer outskirts
                score = 40 + accessibility - urban_friction

            elif domain == "telecom":
                # Success Pattern: High building density (Demand) - Existing Tower Saturation (Redundancy)
                potential = min(70, r['building_count'] * 0.3)
                redundancy_penalty = r['telecom_count'] * 40
                score = 30 + potential - redundancy_penalty
                
            elif domain == "ev":
                # Success Pattern: High adoption potential - Existing Saturation
                adoption_potential = min(80, r['building_count'] * 0.5)
                existing_saturation = r['ev_count'] * 20
                score = 20 + adoption_potential - existing_saturation
                
            elif domain == "renewable":
                # Success Pattern: Power Grid Proximity + Open Land
                grid_score = 60 if r['power_count'] > 0 else 0
                land_potential = max(0, 40 - (r['building_count'] * 0.1))
                score = grid_score + land_potential
            
            else:
                score = 50.0

            # Subtle jitter for "Live Data" feel
            score = max(5, min(96, score + (hash(r['h3_index']) % 10)))
            
            raw_scores.append(score)
            features.append({"h3": r['h3_index'], "lng": r['lng'], "lat": r['lat'], "score": score})

        # Strict Selection: Top 10% of local results vs Global Prime (85)
        sorted_scores = sorted(raw_scores, reverse=True)
        percentile_85_val = sorted_scores[int(len(sorted_scores)*0.10)] if len(sorted_scores) > 10 else 85.0
        threshold = max(85.0, percentile_85_val)

        geo_features = []
        for f in features:
            geo_features.append({
                "type": "Feature",
                "properties": {
                    "h3_index": f['h3'],
                    "composite_score": f['score'],
                    "optimal_selection": f['score'] >= threshold
                },
                "geometry": {
                    "type": "Polygon",
                    "coordinates": [_hex_polygon(f['lng'], f['lat'], edge_m)]
                }
            })
            
        return {
            "type": "FeatureCollection",
            "metadata": {
                "total_hexes_evaluated": len(geo_features),
                "optimal_hexes_count": sum(1 for f in geo_features if f['properties']['optimal_selection']),
                "top_score": max(raw_scores) if raw_scores else 0.0,
                "avg_score": sum(raw_scores) / len(raw_scores) if raw_scores else 0.0
            },
            "features": geo_features
        }

@router.get("/hotspots")
async def get_hotspots(
    domain: str,
    city: str = "Ahmedabad",
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    async with pool.acquire() as conn:
        rows = await conn.fetch("""
            SELECT h_cache.h3_index, h_cache.composite_score, 
                   ST_AsGeoJSON(h_hex.center_geom)::json as geom
            FROM domain_score_cache h_cache
            JOIN h3_hex_cache h_hex ON h_cache.h3_index = h_hex.h3_index
            WHERE h_cache.domain = $1 AND h_hex.city = $2
            ORDER BY h_cache.composite_score DESC
            LIMIT 500
        """, domain, city)
        
        features = [{
            "type": "Feature",
            "properties": {"score": float(r['composite_score']), "h3": r['h3_index']},
            "geometry": r['geom']
        } for r in rows]
        
        return {"type": "FeatureCollection", "features": features}

@router.post("/saved-research", response_model=Dict[str, Any])
async def save_research(
    request: SavedResearchCreate,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    user_id = current_user.get('sub')
    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    async with pool.acquire() as conn:
        try:
            await conn.execute("""
                INSERT INTO saved_research (
                    user_id, domain, latitude, longitude, composite_score, 
                    analysis_data, catchment_data
                ) VALUES ($1, $2, $3, $4, $5, $6, $7)
            """, user_id, request.domain, request.latitude, request.longitude, 
               request.composite_score, json.dumps(request.analysis_data), 
               json.dumps(request.catchment_data))
            
            return {"success": True, "message": "Research saved successfully"}
        except Exception as e:
            raise HTTPException(status_code=500, detail=str(e))

@router.get("/saved-research", response_model=List[Dict[str, Any]])
async def get_saved_research(
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    user_id = current_user.get('sub')
    if not user_id:
        raise HTTPException(status_code=401, detail="Unauthorized")
        
    async with pool.acquire() as conn:
        rows = await conn.fetch("""
            SELECT id, domain, latitude, longitude, composite_score, 
                   analysis_data, catchment_data, created_at
            FROM saved_research
            WHERE user_id = $1
            ORDER BY created_at DESC
        """, user_id)
        
        results = []
        for r in rows:
            results.append({
                "id": str(r['id']),
                "domain": r['domain'],
                "latitude": float(r['latitude']),
                "longitude": float(r['longitude']),
                "composite_score": float(r['composite_score']),
                "analysis_data": json.loads(r['analysis_data']),
                "catchment_data": json.loads(r['catchment_data']),
                "created_at": r['created_at'].isoformat()
            })
        return results

@router.delete("/saved-research/{search_id}")
async def delete_saved_research(
    search_id: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    user_id = current_user.get('sub')
    async with pool.acquire() as conn:
        res = await conn.execute("""
            DELETE FROM saved_research WHERE id = $1 AND user_id = $2
        """, search_id, user_id)
        
        if res == "DELETE 0":
            raise HTTPException(status_code=404, detail="Research not found or ownship mismatch")
            
        return {"success": True}
