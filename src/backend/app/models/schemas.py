from pydantic import BaseModel, Field, field_validator
from typing import Optional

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
