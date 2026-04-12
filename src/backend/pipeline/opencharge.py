import os
import asyncio
import httpx
from typing import List, Dict, Any

# Load env (same pattern as other modules)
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

async def fetch_openchargemap() -> List[Dict[str, Any]]:
    """Fetch a few EV charger points from OpenChargeMap.
    Returns rows matching the ev_infrastructure table (subset of columns).
    """
    api_key = os.getenv('OPENCHARGE_MAP_API_KEY')
    if not api_key:
        raise RuntimeError('OPENCHARGE_MAP_API_KEY not set')
    # Bounding box for Ahmedabad/Gandhinagar: (sw_lat,sw_lng),(ne_lat,ne_lng)
    bbox = "(22.9,72.3),(23.4,72.8)"
    url = f'https://api.openchargemap.io/v3/poi?key={api_key}&boundingbox={bbox}&maxresults=50'
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=HEADERS, timeout=15)
        resp.raise_for_status()
        data = resp.json()
    results = []
    for poi in data:
        # Extract location
        lat = poi.get('AddressInfo', {}).get('Latitude')
        lon = poi.get('AddressInfo', {}).get('Longitude')
        if lat is None or lon is None:
            continue
        geom_wkt = f'POINT({lon} {lat})'
        results.append({
            'asset_type': 'ac_charger_l2',  # generic; could be refined from POI data
            'operator': poi.get('OperatorInfo', {}).get('Title') or 'unknown',
            'geom': geom_wkt,
            'zone_geom': None,
            'max_power_kw': poi.get('Connections', [{}])[0].get('PowerKW'),
            'num_connectors': len(poi.get('Connections', [])),
            'connector_types': [c.get('ConnectionType', {}).get('Title') for c in poi.get('Connections', []) if c.get('ConnectionType')],
            'is_operational': poi.get('StatusType', {}).get('IsOperational', True),
            'is_public': poi.get('AddressInfo', {}).get('IsPublic', True),
            'fee_per_kwh': None,
            'source_name': 'openchargemap',
            'data_vintage': None,
        })
    return results

if __name__ == '__main__':
    async def main():
        chargers = await fetch_openchargemap()
        print('Fetched', len(chargers), 'chargers')
    asyncio.run(main())
