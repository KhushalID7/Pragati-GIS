import httpx
import os
import asyncio
from datetime import datetime, timedelta
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()

class TrafficService:
    def __init__(self):
        self.api_key = os.getenv("TOM_TOM_API_KEY")
        self.base_url = "https://api.tomtom.com/traffic/services/5/incidentDetails"

    async def fetch_incidents(self, min_lat: float, min_lon: float, max_lat: float, max_lon: float) -> List[Dict[str, Any]]:
        """
        Fetches incident details using TomTom v5 API.
        BBox format: minLon,minLat,maxLon,maxLat
        """
        if not self.api_key:
            return []

        # bbox format for v5: minLon,minLat,maxLon,maxLat
        bbox_str = f"{min_lon},{min_lat},{max_lon},{max_lat}"
        
        # v5 uses delay and magnitudeOfDelay, no top-level description or lastReported field in most v5 responses
        url = f"https://api.tomtom.com/traffic/services/5/incidentDetails?key={self.api_key}&bbox={bbox_str}&fields={{incidents{{type,geometry{{type,coordinates}},properties{{id,iconCategory,magnitudeOfDelay,delay,events{{description}}}}}}}}&language=en-GB"

        async with httpx.AsyncClient() as client:
            try:
                response = await client.get(url, timeout=10)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("incidents", [])
                else:
                    print(f"TomTom Error: {response.status_code} - {response.text}")
                    return []
            except Exception as e:
                print(f"Traffic Fetch Failed: {e}")
                return []

    async def sync_incidents_to_db(self, pool, incidents: List[Dict[str, Any]]):
        """
        Saves incidents to the traffic_incidents table.
        """
        if not incidents:
            return

        async with pool.acquire() as conn:
            # Clear expired incidents or upsert new ones
            for inc in incidents:
                props = inc.get("properties", {})
                geom = inc.get("geometry", {})
                
                # Extract description from events if available
                events = props.get("events", [])
                description = events[0].get("description", "") if events else ""
                
                # coordinates are usually [lon, lat] for points, or [[lon, lat], ...] for lines
                coords = geom.get("coordinates", [])
                geom_type = geom.get("type", "Point")
                
                if not coords: continue
                
                # Build WKT string
                if geom_type == "Point":
                    geom_wkt = f"POINT({coords[0]} {coords[1]})"
                elif geom_type == "LineString":
                    pts = ", ".join([f"{p[0]} {p[1]}" for p in coords])
                    geom_wkt = f"LINESTRING({pts})"
                else:
                    # Fallback to the first coordinate if unknown type
                    geom_wkt = f"POINT({coords[0][0] if isinstance(coords[0], list) else coords[0]} {coords[0][1] if isinstance(coords[0], list) else coords[1]})"
                
                last_updated_str = props.get("lastReported")
                if last_updated_str:
                    try:
                        last_updated = datetime.fromisoformat(last_updated_str.replace('Z', '+00:00'))
                    except:
                        last_updated = datetime.utcnow()
                else:
                    last_updated = datetime.utcnow()

                await conn.execute(
                    """
                    INSERT INTO traffic_incidents (
                        incident_id, type, magnitude, delay_seconds, geom, description, last_updated
                    ) VALUES ($1, $2, $3, $4, ST_GeomFromText($5, 4326), $6, $7)
                    ON CONFLICT (incident_id) DO UPDATE SET
                        type = EXCLUDED.type,
                        magnitude = EXCLUDED.magnitude,
                        delay_seconds = EXCLUDED.delay_seconds,
                        geom = EXCLUDED.geom,
                        description = EXCLUDED.description,
                        last_updated = EXCLUDED.last_updated
                    """,
                    props.get("id"),
                    self._map_icon_category(props.get("iconCategory")),
                    props.get("magnitudeOfDelay"),
                    props.get("delay", 0),
                    geom_wkt,
                    description,
                    last_updated
                )

    def _map_icon_category(self, category: int) -> str:
        mapping = {
            0: "Unknown",
            1: "Accident",
            2: "Fog",
            3: "Dangerous Conditions",
            4: "Rain",
            5: "Ice",
            6: "Jam",
            7: "Lane Closed",
            8: "Road Closed",
            9: "Road Works"
        }
        return mapping.get(category, "Other")

traffic_service = TrafficService()
