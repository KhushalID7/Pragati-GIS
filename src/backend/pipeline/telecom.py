import os
import asyncio
import logging
import httpx
from typing import List, Dict, Any

# Load env (same as other modules)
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
logger = logging.getLogger(__name__)

async def fetch_opencellid() -> List[Dict[str, Any]]:
    """Fetch cell tower data from OpenCelliD.
    Returns rows matching the telecom_infrastructure table.
    """
    token = os.getenv('OPENCELLID_TOKEN')
    if not token:
        raise RuntimeError('OPENCELLID_TOKEN not set')
    # Wider bounding box around Ahmedabad/Gandhinagar
    bbox = '72.3,22.9,72.8,23.4'
    url = f'https://opencellid.org/cell/getInArea?key={token}&BBOX={bbox}&format=json'
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=HEADERS, timeout=20)
        if resp.status_code == 429:
            logger.warning("OpenCellID Rate Limit (429) hit. Returning empty list.")
            return []
        resp.raise_for_status()
        data = resp.json()

    if isinstance(data, dict):
        cells = data.get('cells') or data.get('data') or []
    elif isinstance(data, list):
        cells = data
    else:
        cells = []

    first_keys = list(cells[0].keys()) if cells and isinstance(cells[0], dict) else []
    logger.info(
        'Telecom debug: payload_type=%s raw_cells=%s first_cell_keys=%s',
        type(data).__name__,
        len(cells),
        first_keys,
    )

    results = []
    skipped_missing_lat_lon = 0
    skipped_bad_numeric = 0
    for cell in cells:
        if not isinstance(cell, dict):
            skipped_bad_numeric += 1
            continue
        lat_val = cell.get('lat')
        lon_val = cell.get('lon')
        if lat_val is None or lon_val is None:
            skipped_missing_lat_lon += 1
            continue
        try:
            lat = float(lat_val)
            lon = float(lon_val)
        except (TypeError, ValueError):
            skipped_bad_numeric += 1
            continue
        geom_wkt = f'POINT({lon} {lat})'
        results.append({
            'asset_type': 'macro_cell_tower',
            'operator': cell.get('radio') or 'unknown',
            'geom': geom_wkt,
            'city': 'ahmedabad',
            'state': 'Gujarat',
            'tower_height_m': None,
            'technology': [cell.get('radio')] if cell.get('radio') else None,
            'frequency_bands': None,
            'coverage_radius_m': None,
            'fiber_connected': False,
            'nearest_ofc_m': None,
            'source_name': 'opencellid',
            'cellid_id': cell.get('cellid') or cell.get('cid'),
            'data_vintage': None,
        })
    logger.info(
        'Telecom debug: kept=%s skipped_missing_lat_lon=%s skipped_bad_numeric=%s',
        len(results),
        skipped_missing_lat_lon,
        skipped_bad_numeric,
    )
    return results

if __name__ == '__main__':
    async def main():
        towers = await fetch_opencellid()
        print('Fetched', len(towers), 'towers')
    asyncio.run(main())
