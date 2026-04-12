import asyncpg
import json
import math
import logging
from typing import Dict, Any, List
from datetime import datetime

# Setup basic logging for the console so USER can see DB hits
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("intelligence")

class IntelligenceService:
    @staticmethod
    async def get_site_score(conn: asyncpg.Connection, lat: float, lng: float, domain: str) -> Dict[str, Any]:
        """
        Computes a domain-specific GeoSpatial Site Readiness Score.
        Using Geography-based distancing (meters) for accuracy.
        """
        logger.info(f"--- Analyzing Site at Lat: {lat}, Lng: {lng} [Domain: {domain}] ---")

        # 1. Detect Hybrid Scenario (e.g. for Renewable)
        is_built_up = await conn.fetchval(
            "SELECT EXISTS (SELECT 1 FROM building_footprints WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 50))",
            lng, lat
        )
        logger.info(f"Built-up Detection: {is_built_up}")
        
        # 2. Fetch Demographic Context (H3 neighbors)
        # Sort by distance properly using center_geom
        h3_row = await conn.fetchrow("""
            SELECT h3_index, score_demographic, city 
            FROM h3_hex_cache 
            ORDER BY center_geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326) 
            LIMIT 1
        """, lng, lat)
        
        city = h3_row['city'] if h3_row else "Unknown Area"
        logger.info(f"Location Resolved: {city} (H3: {h3_row['h3_index'] if h3_row else 'None'})")

        # 3. Domain Logic
        pillars = {}
        composite = 0.0
        
        if domain == "retail":
            # Search POIs within 2000m (2km)
            competitors = await conn.fetchval(
                "SELECT COUNT(*) FROM points_of_interest WHERE category = 'Retail' AND ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 2000)",
                lng, lat
            )
            # Search Anchors within 3000m (3km)
            anchors = await conn.fetchval(
                "SELECT COUNT(*) FROM points_of_interest WHERE poi_type = 'anchor' AND ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 3000)",
                lng, lat
            )
            # Search Wealth proxied within 5000m
            wealth_proxy = await conn.fetchval(
                "SELECT AVG(avg_transaction_value) FROM upi_spending WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 5000)",
                lng, lat
            ) or 1000.0

            logger.info(f"Retail Data: Competitors={competitors}, Anchors={anchors}, WealthProxy={wealth_proxy}")

            pillars["market_demand"] = {"score": min(100, (float(wealth_proxy)/3000)*100), "reason": f"Avg transaction value around ₹{int(wealth_proxy)} (Radius 5km)"}
            pillars["competition"] = {"score": max(0, 100 - competitors*10), "reason": f"Presence of {competitors} retail competitors in 2km vicinity"}
            pillars["connectivity"] = {"score": min(100, anchors*25), "reason": f"Proximity to {anchors} major anchor tenants in 3km area"}
            composite = (pillars["market_demand"]["score"]*0.4 + pillars["competition"]["score"]*0.3 + pillars["connectivity"]["score"]*0.3)

        elif domain == "warehouse":
            traffic = await conn.fetchval(
                "SELECT COUNT(*) FROM traffic_incidents WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 5000)",
                lng, lat
            )
            freight = await conn.fetchval(
                "SELECT EXISTS (SELECT 1 FROM freight_nodes WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 10000))",
                lng, lat
            )
            logger.info(f"Logistics Data: TrafficIncidents={traffic}, NearFreightHub={freight}")
            
            pillars["logistics"] = {"score": 90 if freight else 40, "reason": "Optimized proximity to multimodal freight nodes" if freight else "Sub-optimal distance from heavy logistics hubs"}
            pillars["congestion"] = {"score": max(0, 100 - traffic*15), "reason": f"Detected {traffic} traffic delays within 5km coverage zone"}
            composite = (pillars["logistics"]["score"]*0.6 + pillars["congestion"]["score"]*0.4)

        elif domain == "telecom":
            # Search local demand (buildings in 1km)
            pop_density = await conn.fetchval(
                "SELECT COUNT(*) FROM building_footprints WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 1000)",
                lng, lat
            )
            # Redundancy check: Are there existing towers in 500m?
            nearby_towers = await conn.fetchval(
                "SELECT COUNT(*) FROM telecom_infrastructure WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 500)",
                lng, lat
            )
            logger.info(f"Telecom Data: LocalBuildings={pop_density}, NearbyTowers={nearby_towers}")
            
            pillars["market_potential"] = {"score": min(100, pop_density * 0.4), "reason": f"Found {pop_density} addressable consumption units in 1km radius"}
            pillars["non_redundancy"] = {"score": 100 if nearby_towers == 0 else 20, "reason": "High network expansion value in underserved blank-spot" if nearby_towers == 0 else f"Existing coverage overlap with {nearby_towers} nearby tower(s)"}
            composite = (pillars["market_potential"]["score"]*0.6 + pillars["non_redundancy"]["score"]*0.4)

        elif domain == "ev":
            residential_density = await conn.fetchval(
                "SELECT COUNT(*) FROM building_footprints WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 500)",
                lng, lat
            )
            saturation = await conn.fetchval(
                "SELECT COUNT(*) FROM ev_infrastructure WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 500)",
                lng, lat
            )
            logger.info(f"EV Data: ResidentialDensity={residential_density}, Saturation={saturation}")
            
            pillars["adoption_potential"] = {"score": min(100, residential_density * 0.8), "reason": f"High density residential clusters ({residential_density} units) identified"}
            pillars["supply_gap"] = {"score": max(0, 100 - saturation*25), "reason": "Underserved cell with zero public chargers" if saturation == 0 else f"Supply saturation: {saturation} public charging points in 500m"}
            composite = (pillars["adoption_potential"]["score"]*0.5 + pillars["supply_gap"]["score"]*0.5)

        elif domain == "renewable":
            type_label = "Rooftop Solar" if is_built_up else "Utility-Scale Solar"
            if is_built_up:
                footprint = await conn.fetchrow(
                    "SELECT area_m2 FROM building_footprints ORDER BY geom <-> ST_SetSRID(ST_MakePoint($1, $2), 4326) LIMIT 1",
                    lng, lat
                )
                area = float(footprint['area_m2']) if footprint else 0
                logger.info(f"Renewable (Rooftop): Found footprint area {area}")
                score = min(100, (area/500)*100)
                pillars["resource"] = {"score": score, "reason": f"Detected {int(area)}sqm rooftop footprint for solar installation"}
            else:
                infra = await conn.fetchval(
                    "SELECT EXISTS (SELECT 1 FROM power_infrastructure WHERE ST_DWithin(geom::geography, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography, 2000))",
                    lng, lat
                )
                logger.info(f"Renewable (Utility): Near Substation={infra}")
                score = 85 if infra else 30
                pillars["resource"] = {"score": score, "reason": "High evacuation potential near 220kV power grid sub-station" if infra else "Geographically distant from high-voltage power substations"}
            
            pillars["mode"] = {"score": 100, "reason": f"Site categorization: {type_label}"}
            composite = pillars["resource"]["score"]

        # Default fallback
        else:
            composite = 50.0
            pillars["general"] = {"score": 50, "reason": "Information restricted for this specialized domain"}

        logger.info(f"Final Composite Score: {composite}")
        return {
            "composite_score": round(composite, 2),
            "domain": domain,
            "pillars": pillars,
            "location_context": {
                "city": city,
                "is_built_up": is_built_up
            }
        }
