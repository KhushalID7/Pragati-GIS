import asyncio
import asyncpg
import os
import random
from datetime import date
from dotenv import load_dotenv

load_dotenv()

DB_URL = os.getenv("DATABASE_URL")

async def generate_synthetic_upi():
    """
    Uses Zomato 'Cost for Two' as a proxy to fill upi_spending.
    Logic: Zones with high-cost restaurants get higher synthetic UPI scores.
    """
    conn = await asyncpg.connect(DB_URL)
    print("Generating synthetic UPI benchmarks based on wealth proxies...")
    
    try:
        # 1. Fetch restaurants with cost_for_two
        # We look into POIs attributes for cost_for_two
        restaurants = await conn.fetch(
            """
            SELECT name, ST_AsText(geom) as geom, (attributes->>'average_cost_for_two')::numeric as cost
            FROM points_of_interest
            WHERE attributes->>'average_cost_for_two' IS NOT NULL
            """
        )
        
        if not restaurants:
            print("No Zomato data found in POIs. Using geographic randomization for Ahmedabad.")
            # Fallback to random points in AHM if no Zomato data exists yet
            fake_points = []
            for _ in range(50):
                lat = 23.02 + random.uniform(-0.1, 0.1)
                lng = 72.57 + random.uniform(-0.1, 0.1)
                fake_points.append((
                    f"3800{random.randint(0,99):02d}", # Random pincode
                    random.randint(400, 2500), # Avg transaction
                    random.uniform(0.1, 0.9), # Velocity
                    f"POINT({lng} {lat})",
                    date(2026, 4, 1) # period_month
                ))
            batch_data = fake_points
        else:
            print(f"Found {len(restaurants)} restaurants for proxying.")
            batch_data = []
            for r in restaurants:
                cost = float(r['cost'] or 500)
                batch_data.append((
                    "380001",
                    cost * 0.8,
                    min(0.9, (cost / 4000) + random.uniform(0, 0.2)),
                    r['geom'],
                    date(2026, 4, 1)
                ))

        # 2. Ingest
        await conn.executemany(
            """
            INSERT INTO upi_spending (pincode, avg_transaction_value, spending_velocity, geom, period_month, source_name)
            VALUES ($1, $2, $3, ST_GeomFromText($4, 4326), $5, 'zomato_proxy')
            """,
            batch_data
        )
        print(f"Successfully ingested {len(batch_data)} UPI spending benchmarks.")

    except Exception as e:
        print(f"UPI Generation Error: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(generate_synthetic_upi())
