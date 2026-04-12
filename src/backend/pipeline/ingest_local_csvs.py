import os
import pandas as pd
import asyncio
import logging
import re
from typing import List, Dict, Any
from dotenv import load_dotenv
import asyncpg
from pipeline.geocoder_service import geocoder
from pipeline.loader import insert_many, close_pool
from pipeline.preprocessors import preprocess_poi

load_dotenv()

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')

def clean_price(price_str: Any) -> float:
    """Extract numeric price from messy currency strings."""
    if pd.isna(price_str): return 0.0
    try:
        # Remove non-numeric chars except decimals
        clean = re.sub(r'[^\d.]', '', str(price_str))
        return float(clean) if clean else 0.0
    except:
        return 0.0

def calculate_wealth_proxy(price_per_two: float) -> float:
    """
    Map 'Price for 2' to a 0-100 Wealth Index.
    Heuristic: Average meal cost in India ~500. 
    Premium: 2000+, Luxury: 5000+
    """
    if price_per_two <= 0: return 20.0 # Default baseline
    score = (price_per_two / 5000.0) * 100.0
    return min(100.0, max(20.0, score))

async def process_zomato_gandhinagar() -> List[Dict[str, Any]]:
    csv_path = "raw_data/zomato_gandhinagar_data.csv"
    if not os.path.exists(csv_path):
        logging.warning("Zomato Gandhinagar CSV not found.")
        return []
        
    df = pd.read_csv(csv_path)
    results = []
    
    # Process top 200 to test budget (User mentioned 5000 total, but we start safe)
    for _, row in df.head(500).iterrows():
        name = str(row.get('name', 'Unknown'))
        detailed_addr = str(row.get('detailed_address', ''))
        area = str(row.get('address', ''))
        full_addr = f"{name}, {detailed_addr or area}, Gandhinagar, Gujarat"
        
        # Geocode
        res = await geocoder.geocode(full_addr)
        if not res:
            continue
        lat, lng = res
            
        price = clean_price(row.get('cost_per_two'))
        wealth = calculate_wealth_proxy(price)
        
        poi = {
            "name": name,
            "poi_type": "competitor" if wealth > 70 else "complementary",
            "category": str(row.get('category', 'dining')),
            "geom": (lng, lat),
            "city": "gandhinagar",
            "state": "Gujarat",
            "attributes": {
                "cuisine": str(row.get('cusine', '')),
                "wealth_index": wealth,
                "avg_cost_for_two": price,
                "timings": str(row.get('timings', ''))
            }
        }
        results.append(poi)
    
    return results

async def process_all_restaurants() -> List[Dict[str, Any]]:
    csv_path = "raw_data/All_Restaurant_Details.csv"
    if not os.path.exists(csv_path):
        logging.warning("All Restaurant Details CSV not found.")
        return []
        
    df = pd.read_csv(csv_path)
    results = []
    
    for _, row in df.head(500).iterrows():
        name = str(row.get('Hotel Name', 'Unknown'))
        addr = str(row.get('Address', ''))
        full_addr = f"{name}, {addr}, Ahmedabad, Gujarat"
        
        res = await geocoder.geocode(full_addr)
        if not res:
            continue
        lat, lng = res
            
        price = clean_price(row.get('Price (2)'))
        wealth = calculate_wealth_proxy(price)
        
        poi = {
            "name": name,
            "poi_type": "competitor" if wealth > 70 else "complementary",
            "category": "dining",
            "geom": (lng, lat),
            "city": "ahmedabad",
            "state": "Gujarat",
            "attributes": {
                "rating": str(row.get('Rating (5)', '')),
                "wealth_index": wealth,
                "avg_cost_for_two": price
            }
        }
        results.append(poi)
        
    return results

async def main():
    try:
        logging.info("Starting Batch 1: Zomato Gandhinagar...")
        zomato_pois = await process_zomato_gandhinagar()
        if zomato_pois:
            await insert_many("points_of_interest", zomato_pois)
            logging.info(f"Ingested {len(zomato_pois)} POIs from Zomato Gandhinagar.")

        logging.info("Starting Batch 2: All Restaurants Ahmedabad...")
        all_res_pois = await process_all_restaurants()
        if all_res_pois:
            await insert_many("points_of_interest", all_res_pois)
            logging.info(f"Ingested {len(all_res_pois)} POIs from All Restaurant Details.")

    finally:
        await close_pool()

if __name__ == "__main__":
    asyncio.run(main())
