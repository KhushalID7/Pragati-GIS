from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import os

from app.api.v1 import scoring, discovery, nl_query, routing, tiles, domain_evaluation, community
from app.core.database import db
from app.services.growth_model_service import growth_service

app = FastAPI(title="Pragati-GIS API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # Update for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
async def startup_event():
    # Attempt to initialize growth ML model
    growth_service.load_model()
    # Not initializing the asyncpg pool yet intentionally unless environment fully configured
    # To prevent crash loops if DB missing
    pass

@app.on_event("shutdown")
async def shutdown_event():
    await db.disconnect()

@app.get("/health")
async def health_check():
    return {"status": "healthy"}

app.include_router(scoring.router, prefix="/api/v1", tags=["scoring"])
app.include_router(discovery.router, prefix="/api/v1", tags=["discovery"])
app.include_router(nl_query.router, prefix="/api/v1", tags=["nl_query"])
app.include_router(routing.router, prefix="/api/v1", tags=["routing"])
app.include_router(tiles.router, prefix="/api/v1", tags=["tiles"])
app.include_router(domain_evaluation.router, prefix="/api/v1", tags=["domain_evaluation"])
app.include_router(community.router, prefix="/api/v1", tags=["community"])

