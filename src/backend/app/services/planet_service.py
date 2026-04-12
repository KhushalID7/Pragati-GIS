import httpx
import os
from datetime import datetime
from typing import List, Dict, Any
from dotenv import load_dotenv

load_dotenv()

class PlanetService:
    def __init__(self):
        self.api_key = os.getenv("PLANET_INSIGHTS_PLATFORM_KEY")
        self.base_url = "https://api.planet.com/analytics"

    async def fetch_available_analytics(self) -> List[Dict[str, Any]]:
        """
        Lists available analytics collections for the account.
        """
        if not self.api_key:
            return []

        url = f"{self.base_url}/collections"
        async with httpx.AsyncClient() as client:
            try:
                # Basic Auth with key as username, empty password
                response = await client.get(url, auth=(self.api_key, ""), timeout=10)
                if response.status_code == 200:
                    data = response.json()
                    return data.get("collections", [])
                else:
                    print(f"Planet API Error: {response.status_code} - {response.text}")
                    return []
            except Exception as e:
                print(f"Planet Fetch Failed: {e}")
                return []

    async def sync_catalog_to_db(self, pool, collections: List[Dict[str, Any]]):
        """
        Saves collection metadata to the satellite_catalog table.
        Note: This is metadata ABOUT feeds/collections, not the raw images.
        """
        if not collections:
            return

        async with pool.acquire() as conn:
            for coll in collections:
                await conn.execute(
                    """
                    INSERT INTO satellite_catalog (
                        item_id, collection_id, acquired_at, cloud_cover, geom, source
                    ) VALUES ($1, $2, $3, $4, NULL, 'planet')
                    ON CONFLICT (item_id) DO UPDATE SET
                        acquired_at = EXCLUDED.acquired_at,
                        cloud_cover = EXCLUDED.cloud_cover
                    """,
                    coll.get("id"),
                    coll.get("feed_id"),
                    datetime.utcnow(), # Default to current sync time if not provided
                    None
                )

planet_service = PlanetService()
