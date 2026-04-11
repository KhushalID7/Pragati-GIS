import os
import asyncio
import httpx
from typing import Dict, Any

# Simple .env loader to handle environment variables locally
def load_env():
    env_path = os.path.join(os.path.dirname(__file__), "..", ".env")
    if os.path.exists(env_path):
        with open(env_path) as f:
            for line in f:
                line = line.strip()
                if "=" in line and not line.startswith("#"):
                    parts = line.split("=", 1)
                    if len(parts) == 2:
                        key = parts[0].strip()
                        value = parts[1].strip().strip('"').strip("'")
                        os.environ[key] = value

# Execute loading
load_env()

async def test_api(name: str, url: str, method: str = "GET", headers: dict = None, json_data: dict = None, params: dict = None):
    """Generic async API tester"""
    try:
        async with httpx.AsyncClient() as client:
            if method == "GET":
                resp = await client.get(url, headers=headers, params=params, timeout=15)
            else:
                resp = await client.post(url, headers=headers, json=json_data, params=params, timeout=15)
            
            if resp.status_code in [200, 201]:
                return f"✅ SUCCESS: Status {resp.status_code}"
            else:
                return f"❌ FAILED: Status {resp.status_code} - {resp.text}"
    except Exception as e:
        return f"🚨 ERROR: {str(e)}"

async def main():
    print("\n" + "="*50)
    print("      PRAGATI GIS - DATA.GOV.IN TESTER")
    print("="*50 + "\n")

    tasks = []
    
    # Common headers (Data.gov.in sometimes blocks requests without a User-Agent)
    headers = {"User-Agent": "Mozilla/5.0 (PragatiGIS/3.0)"}

    # 1. AQI Test (Real-time Air Quality)
    aqi_key = os.getenv("DATA_GOV_IN_AQI_API_KEY")
    if aqi_key:
        aqi_resource = "3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69"
        tasks.append(test_api(
            "Data.gov.in (AQI)",
            f"https://api.data.gov.in/resource/{aqi_resource}?api-key={aqi_key}&format=json&limit=1",
            headers=headers
        ))
    else: tasks.append(asyncio.sleep(0, "⏩ SKIP: AQI Key missing"))

    # 2. UPI Test (Cross-border Transactions)
    upi_key = os.getenv("DATA_GOV_IN_UPI_API_KEY")
    if upi_key:
        upi_resource = "46b72197-0c1b-49ac-af93-d9b3b9ff3645"
        tasks.append(test_api(
            "Data.gov.in (UPI)",
            f"https://api.data.gov.in/resource/{upi_resource}?api-key={upi_key}&format=json&limit=1",
            headers=headers
        ))
    else: tasks.append(asyncio.sleep(0, "⏩ SKIP: UPI Key missing"))

    # Run all
    results = await asyncio.gather(*tasks)
    
    labels = ["AQI (Real-time Air Quality)", "UPI (Cross-border Trans)"]
    for label, res in zip(labels, results):
        print(f"{label:25} | {res}")

    print("\n" + "="*50)

if __name__ == "__main__":
    asyncio.run(main())
