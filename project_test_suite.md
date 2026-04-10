# Pragati-GIS: Project Status & Verification Guide

This document outlines the testing procedures to verify the core features of the Pragati-GIS platform. Since you have already executed the database migrations and configured the API keys, you can now use this guide to validate the system.

## 1. System Connectivity Check
Before testing features, ensure both services are operational and the environment variables are correctly loaded.

- [ ] **Backend Status**: Visit [http://127.0.0.1:8000/health](http://127.0.0.1:8000/health). You should see `{"status": "healthy"}`.
- [ ] **Frontend Status**: Visit [http://localhost:5173](http://localhost:5173). The map should load with a base layer (Stadia Maps).

---

## 2. Test Phase A: Single-Site Intelligence
**Objective**: Verify the core scoring engine logic for a specific coordinate.

1. **Pin Placement**: Click any location on the map.
   - *Expected*: A "Coordinates" card appears in the **Site Intelligence** panel.
2. **Run Analysis**: Click the **Run Micro-Analysis** button.
   - *Expected*: A detailed score breakdown (0-100) appears. 
   - *Verification*: Check the breakdown for specific scores in Demographic, Transport, and POI categories.
3. **Predictive Overlay**: Toggle the **Predictive Growth** checkbox and re-run the analysis.
   - *Expected*: The score should change slightly (weighted by the Random Forest model predictions).

---

## 3. Test Phase B: Discovery Mode (H3 Heatmap)
**Objective**: Verify the spatial aggregation and hexagonal binning system.

1. **Anchor Pin**: Click a location to set an anchor.
2. **Configure Scan**: In the **Discovery Engine** panel:
   - Set **Scan Radius** to `5.0 km`.
   - Select **Facility Typology** (e.g., *EV Charging Station*).
3. **Execute Scan**: Click **Execute Scan**.
   - *Expected*: The map should render a hexagonal layer (H3).
   - *Visual Check*: 
     - **Green Hexes**: High SRS scores.
     - **Red/Orange Hexes**: Low SRS scores.
     - **Blue Borders**: The top 5% "Optimal Selections".
4. **Telemetry Results**: Verify the "Telemetry Results" card shows the total hexes evaluated and the peak score detected.

---

## 4. Test Phase C: AI Site Advisor (NL Query)
**Objective**: Verify the LLM translation and weight injection system.

1. **Enter Query**: In the **AI Site Advisor** panel, type: 
   - *"Find areas near highways with low competition for a grocery store"*
2. **Translate**: Click **Translate to Weights**.
   - *Expected*: After a few seconds, the "AI Reasoning" block should appear.
   - *Verification*: Ensure the generated weights align with the request (e.g., high `weight_transport` for "near highways").
3. **Apply Profile**: Click **Apply Custom Profile**.
   - *Expected*: The weight sliders (if visible) should update to the AI-generated values.

---

## 5. Test Phase D: Spatial Layers (Vector Tiles)
**Objective**: Verify the dynamic vector tile serving from PostGIS.

1. **Layer Toggle**: Open the **Layer Controls** overlay.
2. **Toggle Points of Interest (POI)**:
   - *Expected*: Small circular markers appear on the map representing commercial/competitor data points.
3. **Toggle Demographic Heatmap**:
   - *Expected*: Shaded polygons appear representing population distribution.

---

## Troubleshooting Checklist
If any of the above fails, check these common points:

| Issue | Potential Cause | Fix |
|---|---|---|
| **Map Blank** | Invalid `VITE_STADIA_MAPS_KEY` | Check `.env.local` in frontend. |
| **Score is 0.0** | Missing data in PostGIS | Ensure migrations and seed data were successful. |
| **Discovery Error** | `ORS_API_KEY` missing | Ensure OpenRouteService key is in backend `.env`. |
| **NL Query Error** | `GROQ_API_KEY` or `ANTHROPIC_API_KEY` missing | Check backend `.env` configurations. |
| **CORS Error** | Backend URL mismatch | Ensure `VITE_API_BASE_URL` in frontend matches backend terminal output. |
