import requests
import asyncio
import asyncpg
import os
import json
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")
OVERPASS_URL = "https://overpass-api.de/api/interpreter"

async def fetch_and_ingest_osm():
    print(f"Starting Robust OSM enrichment (Area-coded)...")

    cities = ["Ahmedabad", "Gandhinagar"]
    
    queries = {
        "points_of_interest": """
            [out:json][timeout:180];
            area["name"="{city}"]->.searchArea;
            (
                nwr["shop"](area.searchArea);
                nwr["amenity"~"bank|atm|school|hospital|pharmacy|cafe|restaurant|mall"](area.searchArea);
            );
            out center body;
        """,
        "ev_infrastructure": """
            [out:json];
            area["name"="{city}"]->.searchArea;
            (
                nwr["amenity"="ev_charging"](area.searchArea);
            );
            out center body;
        """,
        "power_infrastructure": """
            [out:json];
            area["name"="{city}"]->.searchArea;
            (
                nwr["power"="substation"](area.searchArea);
            );
            out center body;
        """,
        "freight_nodes": """
            [out:json];
            area["name"="{city}"]->.searchArea;
            (
                nwr["industrial"~"factory|warehouse"](area.searchArea);
                nwr["landuse"="industrial"](area.searchArea);
            );
            out center body;
        """
    }

    conn = await asyncpg.connect(DB_URL)
    
    for city in cities:
        print(f"--- Processing {city} ---")
        for table, query_tmpl in queries.items():
            query = query_tmpl.format(city=city)
            print(f"Fetching {table} for {city} from Overpass...")
            try:
                response = requests.post(OVERPASS_URL, data={"data": query}, timeout=90)
                if response.status_code != 200:
                    print(f"Failed to fetch {table} for {city}: {response.status_code}")
                    continue
                
                elements = response.json().get("elements", [])
                print(f"Received {len(elements)} items for {table} in {city}.")
                
                batch_data = []
                for el in elements:
                    tags = el.get("tags", {})
                    name = tags.get("name", tags.get("brand", tags.get("operator", "Unknown Asset")))
                    
                    lat = el.get("lat") or el.get("center", {}).get("lat")
                    lon = el.get("lon") or el.get("center", {}).get("lon")
                    
                    if not lat or not lon: continue
                    
                    geom_wkt = f"POINT({lon} {lat})"
                    
                    if table == "points_of_interest":
                        category = "Retail" if "shop" in tags else "Services"
                        if "amenity" in tags:
                            a = tags["amenity"]
                            if a in ["bank", "atm"]: category = "Financial"
                            elif a in ["school", "college", "university"]: category = "Education"
                            elif a in ["hospital", "pharmacy", "clinic"]: category = "Health"
                        
                        poi_type = "anchor" if tags.get("shop") in ["supermarket", "mall", "department_store"] else "complementary"
                        batch_data.append((name, category, poi_type, geom_wkt, city, json.dumps(tags)))
                    
                    elif table == "ev_infrastructure":
                        batch_data.append((name, "Charging Station", geom_wkt, "osm_overpass"))
                    
                    elif table == "power_infrastructure":
                        batch_data.append(("Substation", name, geom_wkt, city, "osm_overpass"))
                    
                    elif table == "freight_nodes":
                        batch_data.append((name, "logistics_park", geom_wkt, "Gujarat", "osm_overpass"))

                if batch_data:
                    try:
                        if table == "points_of_interest":
                            await conn.executemany(
                                "INSERT INTO points_of_interest (name, category, poi_type, geom, city, attributes) VALUES ($1, $2, $3, ST_GeomFromText($4, 4326), $5, $6) ON CONFLICT DO NOTHING",
                                batch_data
                            )
                        elif table == "ev_infrastructure":
                            await conn.executemany(
                                "INSERT INTO ev_infrastructure (name, asset_type, geom, source_name) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4) ON CONFLICT DO NOTHING",
                                batch_data
                            )
                        elif table == "power_infrastructure":
                            await conn.executemany(
                                "INSERT INTO power_infrastructure (asset_type, discom_operator, geom, city, source_name) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5) ON CONFLICT DO NOTHING",
                                batch_data
                            )
                        elif table == "freight_nodes":
                            await conn.executemany(
                                "INSERT INTO freight_nodes (name, node_type, geom, state, source_name) VALUES ($1, $2, ST_GeomFromText($3, 4326), $4, $5) ON CONFLICT DO NOTHING",
                                batch_data
                            )
                        print(f"Successfully ingested {len(batch_data)} rows into {table} for {city}.")
                    except Exception as inner_e:
                        print(f"Database error for {table}: {inner_e}")

            except Exception as e:
                print(f"Error processing {table} for {city}: {e}")

    await conn.close()

if __name__ == "__main__":
    asyncio.run(fetch_and_ingest_osm())
