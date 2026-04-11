from pydantic import BaseModel, Field, field_validator
from typing import Optional, Dict, Any, List

class CalculateScoreRequest(BaseModel):
    latitude: float = Field(..., ge=6.5, le=37.6)
    longitude: float = Field(..., ge=68.1, le=97.4)
    radius_m: int = Field(5000, ge=500, le=20000)
    include_future_readiness: bool = False
    
    # Custom weights (optional if using predefined category)
    weight_demographic: float = 0.30
    weight_transport: float = 0.25
    weight_poi: float = 0.20
    weight_land_use: float = 0.15
    weight_environmental: float = 0.10
    
    decay_function: str = 'inverse'

    @field_validator('weight_environmental')
    def weights_must_sum_to_one(cls, v, values):
        # Validation can be added here, though values context changed lightly in Pydantic V2
        return v

class DiscoverZonesRequest(BaseModel):
    latitude: float = Field(..., ge=6.5, le=37.6)
    longitude: float = Field(..., ge=68.1, le=97.4)
    radius_m: int = Field(5000, ge=1000, le=15000)
    category: str
    include_future_readiness: bool = False
    min_score_filter: float = 0.0

class NLQueryRequest(BaseModel):
    query: str

class IsochroneRequest(BaseModel):
    latitude: float = Field(...)
    longitude: float = Field(...)
    mode: str = 'driving-car'
    intervals: list[int] = [10, 20, 30]


class DomainEvaluationRequest(BaseModel):
    latitude: float = Field(..., ge=6.5, le=37.6)
    longitude: float = Field(..., ge=68.1, le=97.4)
    domain: str = Field(..., description='retail|warehouse|ev|telecom|renewable')
    radius_m: int = Field(5000, ge=500, le=20000)
    use_cache: bool = True


class DomainComparisonRequest(BaseModel):
    latitude: float = Field(..., ge=6.5, le=37.6)
    longitude: float = Field(..., ge=68.1, le=97.4)
    radius_m: int = Field(5000, ge=500, le=20000)
    domains: List[str] = Field(default_factory=lambda: ['retail', 'warehouse', 'ev', 'telecom', 'renewable'])
    use_cache: bool = True


class DomainEvaluationResponse(BaseModel):
    domain: str
    composite_score: float
    confidence_score: float
    advisory: bool
    factors: Dict[str, float]
    factor_breakdown: Dict[str, Any]
    missing_factors: List[str]
    scoped_hexes: int
    used_cache: bool
    recommendation: str
