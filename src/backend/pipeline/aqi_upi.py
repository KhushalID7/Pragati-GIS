import os
import asyncio
import logging
import httpx
from typing import List, Dict, Any

# Load env (same as test script)
def load_env():
    env_path = os.path.join(os.path.dirname(__file__), '..', '.env')
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    key, value = line.split('=', 1)
                    os.environ[key.strip()] = value.strip().strip('"').strip("'")

load_env()

# Common headers for Data.gov.in
HEADERS = {"User-Agent": "Mozilla/5.0 (PragatiGIS/3.0)"}
logger = logging.getLogger(__name__)

async def fetch_aqi() -> List[Dict[str, Any]]:
    """Fetch a few AQI stations from Data.gov.in.
    Returns a list of dicts matching the aqi_stations table columns.
    Skips records missing required fields (station_name, station_code, latitude, longitude).
    """
    api_key = os.getenv('DATA_GOV_IN_AQI_API_KEY')
    if not api_key:
        raise RuntimeError('DATA_GOV_IN_AQI_API_KEY not set')
    resource_id = '3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69'
    url = f'https://api.data.gov.in/resource/{resource_id}?api-key={api_key}&format=json&limit=1000'
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=HEADERS, timeout=15)
        resp.raise_for_status()
        data = resp.json()
    records = data.get('records', [])
    first_keys = list(records[0].keys()) if records else []
    logger.info('AQI debug: raw_records=%s first_record_keys=%s', len(records), first_keys)

    results = []
    skipped_missing_required = 0
    for rec in records:
        name = rec.get('station') or rec.get('station_name')
        code = rec.get('station_code') or rec.get('station_id')
        lat = rec.get('latitude')
        lon = rec.get('longitude')
        if not (name and lat and lon):
            skipped_missing_required += 1
            continue
        lat_f = float(lat)
        lon_f = float(lon)
        geom_wkt = f'POINT({lon_f} {lat_f})'
        results.append({
            'station_name': name,
            'station_code': str(code) if code else f'GEN-{name[:4]}',
            'geom': geom_wkt,
            'aqi_value': int(rec.get('aqi_value') or rec.get('avg_value') or 0),
            'aqi_category': rec.get('aqi_category') or rec.get('category') or 'unknown',
            'source_name': 'data_gov_in',
        })
    logger.info(
        'AQI debug: kept=%s skipped_missing_required=%s',
        len(results),
        skipped_missing_required,
    )
    return results

async def fetch_upi() -> List[Dict[str, Any]]:
    """Fetch UPI spending data (by pincode) from Data.gov.in.
    Returns rows matching the upi_spending table.
    """
    api_key = os.getenv('DATA_GOV_IN_UPI_API_KEY')
    if not api_key:
        raise RuntimeError('DATA_GOV_IN_UPI_API_KEY not set')
    resource_id = '46b72197-0c1b-49ac-af93-d9b3b9ff3645'  # example UPI resource (replace with real ID)
    url = f'https://api.data.gov.in/resource/{resource_id}?api-key={api_key}&format=json&limit=1000'
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=HEADERS, timeout=15)
        resp.raise_for_status()
        data = resp.json()
    records = data.get('records', []) if isinstance(data, dict) else []
    first_keys = list(records[0].keys()) if records else []
    logger.info('UPI debug: raw_records=%s first_record_keys=%s', len(records), first_keys)

    results = []
    skipped_missing_pincode = 0
    skipped_bad_numeric = 0
    for rec in records:
        pincode = rec.get('pincode') or rec.get('pin_code') or rec.get('pincode_no')
        if not pincode:
            skipped_missing_pincode += 1
            continue
        # Expected fields: pincode, period_month, total_transactions, total_value_cr, avg_transaction_value, unique_users, latitude, longitude
        try:
            lat = float(rec.get('latitude') or 0)
            lon = float(rec.get('longitude') or 0)
            total_transactions = int(rec.get('total_transactions', 0))
            total_value_cr = float(rec.get('total_value_cr', 0))
            avg_transaction_value = float(rec.get('avg_transaction_value', 0))
            unique_users = int(rec.get('unique_users', 0))
        except (TypeError, ValueError):
            skipped_bad_numeric += 1
            continue
        geom_wkt = f'POINT({lon} {lat})' if lat and lon else None
        results.append({
            'pincode': str(pincode),
            'geom': geom_wkt,
            'period_month': rec.get('period_month'),
            'total_transactions': total_transactions,
            'total_value_cr': total_value_cr,
            'avg_transaction_value': avg_transaction_value,
            'unique_users': unique_users,
            'source_name': 'data_gov_in',
        })
    logger.info(
        'UPI debug: kept=%s skipped_missing_pincode=%s skipped_bad_numeric=%s',
        len(results),
        skipped_missing_pincode,
        skipped_bad_numeric,
    )
    return results

# Simple test harness (not executed in production)
if __name__ == '__main__':
    async def main():
        aqi = await fetch_aqi()
        upi = await fetch_upi()
        print('AQI rows:', len(aqi))
        print('UPI rows:', len(upi))
    asyncio.run(main())
