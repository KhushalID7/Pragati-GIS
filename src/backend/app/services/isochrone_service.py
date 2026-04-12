import httpx
import os
from typing import Dict, Any, List
from dotenv import load_dotenv

load_dotenv()

TOM_TOM_API_KEY = os.getenv("TOM_TOM_API_KEY")

class IsochroneService:
    @staticmethod
    async def get_catchment_area(lat: float, lng: float, time_minutes: List[int]) -> List[Dict[str, Any]]:
        """
        Fetches Reachable Range polygons from TomTom for 10, 20, 30 mins.
        """
        if not TOM_TOM_API_KEY:
            # Fallback to simple circle if no key
            return []

        results = []
        async with httpx.AsyncClient() as client:
            for mins in time_minutes:
                url = f"https://api.tomtom.com/routing/1/calculateReachableRange/{lat},{lng}/json"
                params = {
                    "key": TOM_TOM_API_KEY,
                    "timeBudgetInSec": mins * 60,
                    "traffic": "true"
                }
                
                try:
                    response = await client.get(url, params=params)
                    if response.status_code == 200:
                        data = response.json()
                        boundary = data.get("reachableRange", {}).get("boundary", [])
                        # Convert to GeoJSON Feature
                        coords = [[p["longitude"], p["latitude"]] for p in boundary]
                        if coords:
                            coords.append(coords[0]) # Close polygon
                            results.append({
                                "minutes": mins,
                                "geometry": {
                                    "type": "Polygon",
                                    "coordinates": [coords]
                                }
                            })
                except Exception as e:
                    print(f"TomTom Isochrone Error ({mins}m): {e}")
        
        return results
