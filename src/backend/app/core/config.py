from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    PROJECT_NAME: str = "Pragati-GIS API"
    VERSION: str = "2.0.0"
    
    # Database
    DATABASE_URL: str
    
    # Auth
    SUPABASE_JWT_SECRET: str
    
    # External APIs
    ORS_API_KEY: str = ""
    GRAPHHOPPER_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    
    # ML Model
    GROWTH_MODEL_PATH: str = "./models/growth_rf_model.pkl"
    
    # Validation Box for India
    INDIA_BBOX_MIN_LAT: float = 6.5
    INDIA_BBOX_MAX_LAT: float = 37.6
    INDIA_BBOX_MIN_LNG: float = 68.1
    INDIA_BBOX_MAX_LNG: float = 97.4

    # New V3 API Keys
    OPENCELLID_TOKEN: str = ""
    GLOBAL_SOLAR_ATLAS_KEY: str = ""
    GLOBAL_WIND_ATLAS_KEY: str = ""
    OPEN_WEATHER_WIND: str = ""
    OPENCHARGE_MAP_API_KEY: str = ""
    DATA_GOV_IN_AQI_API_KEY: str = ""
    DATA_GOV_IN_UPI_API_KEY: str = ""

    # Cloudinary (optional, for user ticket image uploads)
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""
    GOOGLE_SOLAR_API_KEY: str = ""

    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
