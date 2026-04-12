import os
import asyncio
import asyncpg
import json
import chromadb
from chromadb.utils import embedding_functions
from dotenv import load_dotenv

# Load ENV
load_dotenv()
DATABASE_URL = os.getenv("DATABASE_URL")
# Use a simple embedding model
emb_fn = embedding_functions.SentenceTransformerEmbeddingFunction(model_name="all-MiniLM-L6-v2")

async def index_gis_data():
    client = chromadb.PersistentClient(path="./chroma_db")
    collection = client.get_or_create_collection(name="gis_knowledge", embedding_function=emb_fn)
    
    conn = await asyncpg.connect(DATABASE_URL)
    
    print("Indexing UPI Spending (Latest month per pincode)...")
    # Query only the latest month for each pincode to avoid duplicates/stale data
    rows = await conn.fetch("""
        SELECT DISTINCT ON (pincode) 
            pincode, total_value_cr, avg_transaction_value, spending_velocity, period_month
        FROM upi_spending 
        ORDER BY pincode, period_month DESC
    """)
    for row in rows:
        text = f"Pincode {row['pincode']} (as of {row['period_month']}) has a total UPI transaction value of {row['total_value_cr']} Cr. Average transaction value is {row['avg_transaction_value']} INR with a spending velocity of {row['spending_velocity']}."
        collection.upsert(
            ids=[f"upi_{row['pincode']}"],
            documents=[text],
            metadatas=[{"type": "upi", "pincode": row['pincode'], "month": str(row['period_month'])}]
        )

    print("Indexing RERA Projects...")
    rows = await conn.fetch("SELECT project_name, developer_name, total_units, status, city FROM rera_projects")
    for i, row in enumerate(rows):
        text = f"Project '{row['project_name']}' by {row['developer_name']} in {row['city']} has {row['total_units']} units. Current status: {row['status']}."
        collection.upsert(
            ids=[f"rera_{i}"],
            documents=[text],
            metadatas=[{"type": "rera", "name": row['project_name'], "city": row['city']}]
        )

    print("Indexing POIs (Validated Column: 'name')...")
    # Using 'name' as verified from schema check
    rows = await conn.fetch("SELECT name, poi_type, city FROM points_of_interest LIMIT 500")
    for i, row in enumerate(rows):
        text = f"Point of Interest: {row['name']} is a {row['poi_type']} located in {row['city']}."
        collection.upsert(
            ids=[f"poi_{i}"],
            documents=[text],
            metadatas=[{"type": "poi", "name": row['name'], "city": row['city']}]
        )

    print("Indexing Telecom...")
    rows = await conn.fetch("SELECT asset_type, operator, city FROM telecom_infrastructure LIMIT 100")
    for i, row in enumerate(rows):
        text = f"Telecom Asset: {row['operator']} {row['asset_type']} located in {row['city']}."
        collection.upsert(
            ids=[f"tel_{i}"],
            documents=[text],
            metadatas=[{"type": "telecom", "operator": row['operator'], "city": row['city']}]
        )
    
    await conn.close()
    print("Indexing complete.")

if __name__ == "__main__":
    asyncio.run(index_gis_data())
