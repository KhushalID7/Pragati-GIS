# Pragati GIS

![React](https://img.shields.io/badge/Frontend-React%20%7C%20Vite-61DAFB.svg)
![FastAPI](https://img.shields.io/badge/Backend-FastAPI%20%7C%20Python-009688.svg)
![Supabase](https://img.shields.io/badge/Database-Supabase%20%7C%20PostGIS-3ECF8E.svg)

**Pragati GIS** is an advanced, domain-specific Spatial Intelligence Platform. By fusing diverse geospatial layers, multi-modal natural language AI, and predictive analytics, Pragati GIS enables enterprise companies and standard users to make hyper-optimized, data-driven decisions on physical site selection and infrastructural deployment.

---

## Core Features

* **Interactive Hardware-Accelerated Mapping:** High-resolution map visualization powered by MapLibre GL JS and Deck.GL framework.
* **AI-Powered Site Discovery (Discovery Mode):** Describe what you are looking for in plain English (e.g., "Find me a location for an EV charger near highway toll plazas") and let Groq's LLaMA-3 models automatically construct and execute weighted spatial matrix calculations.
* **Multi-Domain Scoring Matrix (v3.0):** Specialized geospatial processing algorithms catering individually to five major industries (Retail, Logistics, EV Infrastructure, Telecom, and Renewable Energy).
* **Role-Based Access Control:** Secure JWT authentication via Supabase routing standard Users to educational/explorational hubs, and Enterprise Companies to advanced geospatial map canvases.

---

## System Design and Architecture

Pragati GIS is engineered with a scalable, heavy data-processing pipeline that pushes geographical computation to the database layer (PostGIS) while keeping API resolution times extremely low via pre-calculated hex gridding.

### 1. Data Ingestion Pipeline (Local to Cloud)

* External data providers (OSM, NASA VIIRS, Data.gov.in, Global Solar Atlas, TRAI) are scraped or requested via Python ingestion scripts.
* These scripts parse raw JSON/GeoJSON formats, enforce basic schema validation, and upload strictly spatial geometries directly to PostgreSQL.

### 2. Hexagonal Spatial Caching (H3 Indexing)

* Instead of dynamically intersecting 20+ layers on the fly, Pragati GIS tessellates the target city (e.g., Ahmedabad) into Uber H3 Hexagons (Resolution 9).
* A batch scoring engine runs in the background, computing domain-specific sub-scores for each hexagon.
* Results are cached in the `domain_score_cache` table containing aggregate evaluations.

### 3. Application Flow

* **Client Interface:** React frontend intercepts user input and manages map states using MapLibre GL JS.
* **API Gateway:** FastAPI endpoints validate JWTs, process user queries, and inject Groq (LLaMA-3) inferences mapping natural language to backend variables.
* **Query Execution:** Queries are routed to Supabase PostgreSQL, which executes lightning-fast filtered spatial queries against the pre-calculated `domain_score_cache` returning optimized H3 indexes.

---

## The 5 Intelligence Domains

The backend intelligence engine natively ingests and evaluates diverse metric grids customized heavily to specific structural deployments.

1. **Retail & Q-Commerce:** Evaluates building footprints, Open Buildings MDU density proxies, NPCI UPI spending patterns, and nighttime satellite luminosity.
2. **Warehouse & Logistics:** Analyzes macro-connectivity using FASTag toll data, port/dry-port proximity, IMD AQI/Flood hazard levels, and DFC connections.
3. **EV Charging:** Tracks DISCOM power infrastructure capacities (MVA limits), existing charging network clustering, state subsidy geofences, and highway detours.
4. **Telecom 5G & Towers:** Computes RF propagation through 3D topographic building maps, scans EMF saturation limits, and maps fiber optic backhauls.
5. **Renewable Energy:** Intersects NRSC wasteland parcels with Solar GHI resources (Global Solar Atlas) and 100m/200m Wind Speed velocity profiles.

---

## Technology Stack

### Frontend

* **Core:** React 18, Vite, TypeScript
* **Styling:** Tailwind CSS, Lucide React (Icons), Custom Design Tokens
* **Mapping:** MapLibre GL JS, React-Map-GL, Turf.js
* **State Management:** React Context (AuthContext)

### Backend

* **Core:** FastAPI (Python), Uvicorn, Pydantic
* **Database:** Supabase (PostgreSQL 15 + PostGIS + pgRouting)
* **Spatial Indexing:** Uber H3 Hexagonal Hierarchical Spatial Index
* **AI Engine:** Groq API (LLaMA-3) for Natural Language Translations
* **Geospatial Processing:** GeoPandas, SQLAlchemy, Shapely

---

## Getting Started

### Prerequisites

* Node.js v18+
* Python 3.10+
* Supabase cloud account

### 1. Database Configuration

* Create a Supabase project and enable **PostGIS**.
* In your SQL Editor, execute the initial v2 schema via `src/backend/db_init.sql`.
* Execute the v3 multi-domain expansions via `src/backend/db_init_v3.sql`.

### 2. Environment Variables

You will need to supply API Keys for specific backend features. Setup your `.env` files:

* **Backend (`src/backend/.env`)** - Create from `.env.example`. Requires Supabase credentials, Groq API key, and optional specialized domain keys (OpenChargeMap, OpenCelliD, etc).
* **Frontend (`src/frontend/.env.local`)** - Create from `.env.example`. Requires Supabase URL and anonymous anon key.

### 3. Start the Backend API

```bash
cd src/backend
# Create and activate a python virtual environment (recommended)
python -m venv venv
venv\Scripts\activate
# Install dependencies
pip install -r requirements.txt
# Run the FastAPI server natively via Uvicorn
uvicorn app.main:app --reload
```

*Backend runs on: `http://localhost:8000`*

### 4. Start the Frontend UI

```bash
cd src/frontend
# Install Node dependencies
npm install
# Start the Vite development server
npm run dev
```

*Frontend runs on: `http://localhost:5173`*

---

## Project Structure

```text
Pragati-GIS/
├── instructions/             # Project documentation, architectures, and SQL schemas
├── src/
│   ├── backend/              # Python FastAPI Application
│   │   ├── app/              # API Endpoints, Core logic, and Auth Dependencies
│   │   ├── models/           # Machine Learning growth prediction checkpoints
│   │   ├── requirements.txt  # Python packages
│   │   ├── extract.py        # Migrator builder
│   │   └── db_init_v3.sql    # Database schema V3
│   │
│   └── frontend/             # React + Vite UI
│       ├── public/           # Static assets
│       ├── src/
│       │   ├── components/   # Reusable UI elements (MapLibre wrappers, layouts)
│       │   ├── contexts/     # Auth Context
│       │   ├── pages/        # Route views (Landing, User Dashboard, Company Dashboard)
│       │   └── index.css     # Global styles and Tailwind definitions
```
