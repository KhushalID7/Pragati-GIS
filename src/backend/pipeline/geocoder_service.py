import os
import httpx
import logging
from typing import Optional, Tuple, Dict
from functools import lru_cache

logger = logging.getLogger(__name__)

def load_env():
    env_path = os.path.join(os.path.dirname(__file__), '..', '.env')
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if '=' in line and not line.startswith('#'):
                    k, v = line.split('=', 1)
                    os.environ[k.strip()] = v.strip().strip('"').strip("'")

class GeocoderService:
    def __init__(self):
        load_env()
        # Using the key provided in .env (Assuming it has Geocoding API enabled)
        self.api_key = os.getenv('GOOGLE_SOLAR_API_KEY')
        self.base_url = "https://maps.googleapis.com/maps/api/geocode/json"

    async def geocode(self, address: str) -> Optional[Tuple[float, float]]:
        """
        Converts an address string to (latitude, longitude) using Google Maps Geocoding API.
        """
        if not self.api_key:
            logger.warning("Google Maps API key not found in environment.")
            return None

        # Clean address
        address = address.strip()
        if not address:
            return None

        params = {
            "address": address,
            "key": self.api_key,
            "region": "in" # Prioritize India
        }

        async with httpx.AsyncClient() as client:
            try:
                resp = await client.get(self.base_url, params=params, timeout=10)
                resp.raise_for_status()
                data = resp.json()

                if data["status"] == "OK":
                    location = data["results"][0]["geometry"]["location"]
                    return float(location["lat"]), float(location["lng"])
                elif data["status"] == "ZERO_RESULTS":
                    logger.info(f"No geocoding results for: {address}")
                    return None
                elif data["status"] == "OVER_QUERY_LIMIT":
                    logger.error("Google Maps API query limit reached!")
                    return None
                else:
                    logger.error(f"Geocoding error {data['status']}: {data.get('error_message', 'Unknown Error')}")
                    return None

            except Exception as e:
                logger.error(f"Geocoding request failed for {address}: {str(e)}")
                return None

# Singleton-like instance
geocoder = GeocoderService()
