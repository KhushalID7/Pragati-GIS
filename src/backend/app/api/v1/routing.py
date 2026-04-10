from fastapi import APIRouter, Depends
from app.models.schemas import IsochroneRequest
from app.core.dependencies import get_current_user
from typing import Dict, Any

router = APIRouter()

@router.post("/get-isochrones")
async def get_isochrones(
    request: IsochroneRequest,
    current_user: Dict[str, Any] = Depends(get_current_user)
):
    # Stub: Would check isochrone_cache and fallback to ORS Api
    return {
        "status": "cached",
        "mode": request.mode,
        "features": []
    }
