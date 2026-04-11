import os
import asyncio
import httpx
from typing import List, Dict, Any

def load_env():
    env_path = os.path.join(os.path.dirname(__file__), '..', '.env')
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    k, v = line.split('=', 1)
                    os.environ[k.strip()] = v.strip().strip('"').strip("'")

load_env()

HEADERS = {"User-Agent": "Mozilla/5.0 (PragatiGIS/3.0)"}

async def fetch_ors_isochrone(lat: float = 23.0225, lon: float = 72.5714, minutes: int = 10) -> List[Dict[str, Any]]:
    """Fetch an isochrone polygon from OpenRouteService.
    Returns a list with a single dict containing the geometry WKT.
    """
    api_key = os.getenv('ORS_API_KEY')
    if not api_key:
        raise RuntimeError('ORS_API_KEY not set')
    url = 'https://api.openrouteservice.org/v2/isochrones/driving-car'
    payload = {
        "locations": [[lon, lat]],
        "range": [minutes * 60],
        "attributes": ["area", "reachfactor"],
        "units": "m"
    }
    async with httpx.AsyncClient() as client:
        resp = await client.post(url, json=payload, headers={**HEADERS, "Authorization": api_key}, timeout=15)
        resp.raise_for_status()
        data = resp.json()
    # ORS returns GeoJSON; extract first polygon
    features = data.get('features', [])
    if not features:
        return []
    geom_geojson = features[0].get('geometry')
    # Convert to WKT using simple helper (requires shapely, but we store GeoJSON as text for now)
    return [{
        'lat': lat,
        'lon': lon,
        'minutes': minutes,
        'geom_geojson': geom_geojson,
        'source_name': 'openrouteservice'
    }]

if __name__ == '__main__':
    async def main():
        iso = await fetch_ors_isochrone()
        print('Fetched isochrone', iso)
    asyncio.run(main())
