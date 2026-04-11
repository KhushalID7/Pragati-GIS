import os
import asyncio
import httpx
from datetime import datetime, timezone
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

async def fetch_openweather() -> List[Dict[str, Any]]:
    """Fetch current weather (wind) for Ahmedabad from OpenWeather.
    Returns rows matching the weather_observations table (simplified).
    """
    api_key = os.getenv('OPEN_WEATHER_WIND')
    if not api_key:
        raise RuntimeError('OPEN_WEATHER_WIND not set')
    city = 'Ahmedabad'
    url = f'https://api.openweathermap.org/data/2.5/weather?q={city}&appid={api_key}'
    async with httpx.AsyncClient() as client:
        resp = await client.get(url, headers=HEADERS, timeout=15)
        resp.raise_for_status()
        data = resp.json()
    # Extract needed fields
    wind = data.get('wind', {})
    main = data.get('main', {})
    results = [{
        'city': city,
        'observation_time': datetime.fromtimestamp(data.get('dt'), tz=timezone.utc) if data.get('dt') else None,
        'wind_speed_ms': wind.get('speed'),
        'wind_deg': wind.get('deg'),
        'temperature_k': main.get('temp'),
        'humidity_pct': main.get('humidity'),
        'source_name': 'openweather',
    }]
    return results

if __name__ == '__main__':
    async def main():
        weather = await fetch_openweather()
        print('Fetched', len(weather), 'weather records')
    asyncio.run(main())
