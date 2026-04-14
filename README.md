# Pragati GIS — AI-Powered Geospatial Site Readiness Intelligence

![React](https://img.shields.io/badge/Frontend-React%20%7C%20Vite-61DAFB.svg?style=for-the-badge&logo=react)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-009688.svg?style=for-the-badge&logo=fastapi)
![Supabase](https://img.shields.io/badge/Database-Supabase%20%7C%20PostGIS-3ECF8E.svg?style=for-the-badge&logo=supabase)
![PostgreSQL](https://img.shields.io/badge/SQL-PostgreSQL-4169E1.svg?style=for-the-badge&logo=postgresql)

**Pragati GIS** is an enterprise-grade Spatial Intelligence Platform designed to optimize physical infrastructure deployment. By fusing multi-source geospatial data with AI-driven natural language processing, it transforms complex geographic datasets into actionable "Site Readiness Reports" for high-stakes decision-making.

---

## The Vision: From GIS to Spatial AI

Traditional GIS tools are passive—they store data but rarely provide answers. **Pragati GIS** is active. It doesn't just show you a map; it evaluates it against industry-specific "Success Heuristics" to tell you *where* your next retail store, EV charger, or 5G tower should be located.

### Key Breakthroughs
- **AI Analyst Layer**: Translates vague natural language queries into exact spatial weight matrices.
- **Hexagonal Intelligence**: Uses Uber's H3 grid to pre-calculate and cache complex spatial intersections.
- **Real-Time Data Fusion**: Mixes static census data with live traffic congestion and atmospheric quality indexes.
- **Enterprise Workspaces**: Private vaults for companies to save, analyze, and track potential site acquisitions.

---

## System Architecture & Design

Pragati GIS follows a **"Compute-Heavy, Query-Light"** philosophy. Most spatial processing is handled during the ingestion and caching phases, allowing for sub-second retrieval during live use.

### High-Level System Design
![System Design](./System%20Design.png)

### Core Analysis Workflow
![Flow diagram](./Flow%20diagram.png)

### The Spatial Grid (H3)
We use the **H3 Hexagonal Hierarchical Spatial Index** (Resolution 9, ~450m edge length). Hexagons offer advantages over square grids:
1. **Consistent Centroid Distance**: The distance between a cell and its 6 neighbors is always the same.
2. **Smooth Gradation**: Hexagons minimize the jagged "boundary effects" seen in square grids.

### Data Sync Pipeline
1. **Extraction (Local)**: Python scripts fetch data from OSM, NASA (VIIRS), and Government open portals.
2. **Synchronization**: Raw data is ingested into PostGIS via `asyncpg`.
3. **Hex-Enrichment**: A background process maps each point/polygon to an H3 index.
4. **Scoring Engine**: Domain-specific heuristics calculate "Readiness Scores" which are cached in the `domain_score_cache`.

---

## Detailed Folder Structure

```text
Pragati-GIS/
│
├── instructions/               # Core Project Documentation
│   ├── 00_PROJECT_OVERVIEW.md  # Vision & Strategy
│   ├── 01_PROBLEM_SOLUTION.md  # Pain Point Analysis
│   ├── 02_ARCHITECTURE.md      # Backend/Frontend Flow
│   └── 03_DATABASE_SCHEMA.md   # PostGIS Table Definitions
│
├── src/
│   ├── backend/                # FAST API (Python) Implementation
│   │   ├── app/
│   │   │   ├── api/            # V1 Endpoints (Analysis, Community, Auth)
│   │   │   ├── core/           # DB Pool, JWT Logic, Config
│   │   │   ├── models/         # Pydantic Schemas
│   │   │   └── services/       # Domain Scanners (Intelligence, Traffic, AI)
│   │   ├── pipeline/           # Data Ingestion & DB Migrations
│   │   ├── requirements.txt    # Python Dependency Graph
│   │   └── .env                # Secrets (Supabase, Groq API)
│   │
│   └── frontend/               # VITE (React) Implementation
│       ├── src/
│       │   ├── components/     # UI Shell, MapCanvas, Side Panels
│       │   ├── contexts/       # Auth & State Management
│       │   ├── layouts/        # Protected & Root Layouts
│       │   ├── lib/            # Supabase Client, Domain Configs
│       │   ├── pages/          # Landing, Dashboard, AI Search, Admin
│       │   ├── utils/          # Math & GeoJSON helpers
│       │   ├── App.tsx         # Routing Logic
│       │   └── index.css       # Premium Styling (Bento & Glassmorphism)
│
├── database/                   # raw SQL setups (Manual SQL Editor fallback)
│   └── migrations/             # Incremental schema updates (001-017)
│
└── README.md                   # This master documentation
```

---

## 🧠 Intelligence Domains

We support 5 specialized intelligence layers, each with custom heuristics:

1. **Retail & Q-Commerce**: Optimized for high footfall. Penalizes over-saturation in existing clusters.
2. **Warehouse & Logistics**: Prioritizes macro-connectivity (Fastag toll plazas) and open terrain.
3. **EV Infrastructure**: Focuses on DISCOM power capacity and highway proximity.
4. **Telecom 5G**: Models signal propagation via building footprints and existing tower density.
5. **Renewable Energy**: Correlates NRSC wasteland data with Solar GHI and Wind Velocity profiles.

---

## Technology Stack

| Component | Technology | Rationale |
| :--- | :--- | :--- |
| **Frontend** | React + Vite | Fast HMR and lightweight bundle size. |
| **Mapping** | MapLibre GL JS | Fully open-source, performant WebGL rendering. |
| **Backend** | FastAPI | High-performance async Python with typed validation. |
| **Database** | PostGIS | Peerless industry standard for spatial SQL. |
| **AI LLM** | Groq (Llama-3.3) | Ultra-low latency inference for natural language queries. |
| **Design** | Vanilla CSS | Custom premium "Bento-grid" aesthetics without boilerplate constraints. |

---

## Setup & Installation

### Backend Terminal
```bash
# Set up environment
cd src/backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt

# Run migrations to set up the DB
python pipeline/db_migrate.py

# Start Server
uvicorn app.main:app --reload
```

### Frontend Terminal
```bash
cd src/frontend
npm install
npm run dev
```

---

## Layered System Architecture

PRAGATI GIS follows a modular, layered architecture designed to make location intelligence fast, scalable, and explainable.

### 1. Frontend Layer (React + MapLibre)
The UI is built using **React** with **Vite** for high-performance modular development. Geospatial visualization is powered by **MapLibre GL JS**, providing:
- **Interactive Canvases**: Smooth zoom, pan, and real-time marker rendering.
- **Dynamic Overlays**: Heatmap layers and optimal zone boundaries.
- **Enterprise Modules**: Live Location Analysis, Geo Explorer, and AI Regional Assistant.

### 2. Backend Processing Layer (FastAPI)
The backend acts as the core geospatial intelligence engine. It is responsible for:
- **Request Orchestration**: Mapping user parameters to spatial queries.
- **Geofence Validation**: Ensuring analysis remains within high-fidelity data bounds (e.g., Ahmedabad).
- **Core Modules**: 
    - `IntelligenceService`: Calculates weighted factor-based scores.
    - `IsochroneService`: Generates travel-time catchment buffers.
    - `dataService`: Aggregates live infrastructure data from distributed APIs.
    - `llmInsightsService`: Generates explainable natural language insights.

### 3. Data & Storage Layer
A hybrid model capturing both structural "ground truth" and volatile real-world conditions.
- **Static Base Truth (PostGIS)**: Population density, industrial geofences, and road networks stored in Supabase.
- **Dynamic Live Streams**:
    - **OpenStreetMap**: Commercial density, POIs, and shop clustering.
    - **OpenChargeMap**: Live EV charging infrastructure.
    - **OpenWeather & Solar Atlas**: Environmental and resource suitability.
    - **NASA VIIRS**: Nighttime luminosity (Economic proxy).

### 4. Geospatial Analysis Layer
The heart of the platform's decision logic:
- **Buffer Generation**: Creates a local analysis radius around the selected site.
- **Metric Heuristics**: Calculates Demand, Accessibility, Infrastructure Readiness, and Competition Gap.
- **Scoring Weightage**: Each domain uses a unique formula (e.g., EV focuses on DISCOM capacity while Retail focuses on footfall density).
- **Final Output**: A 0–100 Readiness Score combining structural and live environmental metrics.

### 5. AI Intelligence Layer (Explainability)
PRAGATI GIS integrates **Groq LLM** as an explainability anchor. 
> [!IMPORTANT]
> The AI does not generate scores—it interprets them. Scores are calculated deterministically by the backend to ensure zero-hallucination data integrity.

The AI receives computed factor scores and category context to generate:
- **Business Recommendations**: Actionable "Go/No-Go" logic.
- **Risk Mitigation**: Identification of infrastructural or competitive threats.
- **Contextual Insights**: Explaining *why* a location scored a specific value.

---

## Workflow Summary

1. **Input**: User selects a sector (e.g., Retail) and a location.
2. **Request**: Frontend triggers the `/analyze` event.
3. **Data Fetch**: Backend pulls local PostGIS data and hits live infrastructure APIs.
4. **Processing**: The Scoring Engine calculates the multi-pillar readiness score.
5. **Identification**: Optimal zones are identified using the H3 grid threshold.
6. **Interpretation**: Groq AI generates customized strategic insights based on the score.
7. **Display**: Frontend renders the score card, heatmap, and AI recommendations.

---

## Key Strengths
- **Scalability**: Modular services allow for easy expansion into new cities and domains.
- **Explainability**: Bridges the gap between raw data and human decision-making.
- **Data Fidelity**: Combines cached structural data with high-frequency live updates.

**PRAGATI GIS works like a digital geospatial consultant: it sees the map, analyzes real-world conditions, scores every opportunity, and tells the user where to invest and why.**

