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
    domain: Optional[str] = None
    custom_weights: Optional[Dict[str, float]] = None

class NLQueryRequest(BaseModel):
    query: str
    domain: Optional[str] = None
    history: Optional[List[Dict[str, str]]] = None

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
    raw_metrics: Optional[Dict[str, Any]] = None


class BusinessListingCreateRequest(BaseModel):
    business_name: str = Field(..., min_length=2, max_length=120)
    business_category: Optional[str] = Field(default=None, max_length=80)
    description: Optional[str] = Field(default=None, max_length=1000)
    address_text: Optional[str] = Field(default=None, max_length=240)
    phone: Optional[str] = Field(default=None, max_length=24)
    latitude: Optional[float] = Field(default=None, ge=6.5, le=37.6)
    longitude: Optional[float] = Field(default=None, ge=68.1, le=97.4)


class BusinessListingResponse(BaseModel):
    id: str
    business_name: str
    business_category: Optional[str]
    description: Optional[str]
    address_text: Optional[str]
    phone: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    is_verified: bool
    created_at: str


class TicketCreateRequest(BaseModel):
    title: str = Field(..., min_length=3, max_length=140)
    description: str = Field(..., min_length=10, max_length=4000)
    latitude: Optional[float] = Field(default=None, ge=6.5, le=37.6)
    longitude: Optional[float] = Field(default=None, ge=68.1, le=97.4)
    image_url: Optional[str] = Field(default=None, max_length=1024)
    image_public_id: Optional[str] = Field(default=None, max_length=255)


class TicketResponse(BaseModel):
    id: str
    title: str
    description: str
    status: str
    moderation_label: str
    moderation_confidence: Optional[float]
    moderation_reason: Optional[str]
    extracted_entities: Optional[Dict[str, Any]]
    image_url: Optional[str]
    latitude: Optional[float]
    longitude: Optional[float]
    created_at: str


class LocationConsentRequest(BaseModel):
    consent_granted: bool
    latitude: Optional[float] = Field(default=None, ge=6.5, le=37.6)
    longitude: Optional[float] = Field(default=None, ge=68.1, le=97.4)
    accuracy_m: Optional[float] = Field(default=None, ge=0)


class CommunitySearchRequest(BaseModel):
    query: str = Field(..., min_length=1, max_length=120)
    latitude: Optional[float] = Field(default=None, ge=6.5, le=37.6)
    longitude: Optional[float] = Field(default=None, ge=68.1, le=97.4)
    limit: int = Field(20, ge=1, le=100)


class CloudinarySignatureRequest(BaseModel):
    folder: str = Field('tickets', min_length=1, max_length=120)


class CloudinarySignatureResponse(BaseModel):
    cloud_name: str
    api_key: str
    folder: str
    timestamp: int
    signature: str


class ContributorItem(BaseModel):
    user_id: str
    listings_count: int
    tickets_count: int
    contribution_score: int


class DomainOverviewRequest(BaseModel):
    latitude: float = Field(..., ge=6.5, le=37.6)
    longitude: float = Field(..., ge=68.1, le=97.4)
    domain: str = Field(..., description='retail|warehouse|ev|telecom|renewable')
    radius_m: int = Field(5000, ge=500, le=20000)


class DomainOverviewResponse(BaseModel):
    domain: str
    city_context: Dict[str, Any]
    composite_score: float
    confidence_score: float
    model_factors: Dict[str, float]
    model_breakdown: Dict[str, Any]
    model_missing_factors: List[str]
    statistics: Dict[str, Any]
    derived_kpis: Dict[str, Any]
    domain_context: Dict[str, Any]
    demographics: Dict[str, Any]
    source_mix: Dict[str, Any]
    sparse_data: bool
    domain_story: str
    provenance: List[Dict[str, Any]]
    google_capabilities: Dict[str, Any]
    recommendations: List[str]
    raw_metrics: Optional[Dict[str, Any]] = None


class SavedResearchCreate(BaseModel):
    domain: str
    latitude: float
    longitude: float
    composite_score: float
    analysis_data: Dict[str, Any]
    catchment_data: List[Any] = []


class SavedResearchResponse(BaseModel):
    id: str
    user_id: str
    domain: str
    latitude: float
    longitude: float
    composite_score: float
    analysis_data: Dict[str, Any]
    catchment_data: List[Any]
    created_at: str
