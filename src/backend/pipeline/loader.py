import os
import asyncio
import asyncpg
from typing import List, Dict, Any

# Load environment variables (same logic as test script)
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

# Database connection pool (singleton)
_pool: asyncpg.Pool = None

async def get_pool() -> asyncpg.Pool:
    global _pool
    if _pool is None:
        _pool = await asyncpg.create_pool(dsn=os.getenv('DATABASE_URL'))
    return _pool


async def close_pool() -> None:
    """Close the shared asyncpg pool before event-loop shutdown."""
    global _pool
    if _pool is not None:
        await _pool.close()
        _pool = None

async def insert_many(table: str, rows: List[Dict[str, Any]]):
    if not rows:
        return 0
    pool = await get_pool()
    columns = list(rows[0].keys())
    col_str = ','.join(f'"{c}"' for c in columns)
    
    placeholders = []
    flat_vals = []
    for row_idx, row in enumerate(rows):
        row_placeholders = []
        for col in columns:
            val = row[col]
            if 'geom' in col and isinstance(val, (list, tuple)) and len(val) == 2:
                # Spatial handle: (lng, lat) -> ST_SetSRID
                flat_vals.extend([val[0], val[1]])
                phs_idx = len(flat_vals) - 1
                row_placeholders.append(f'ST_SetSRID(ST_MakePoint(${phs_idx}, ${phs_idx+1}), 4326)')
            else:
                flat_vals.append(val)
                row_placeholders.append(f'${len(flat_vals)}')
        placeholders.append(f"({','.join(row_placeholders)})")
        
    values_str = ','.join(placeholders)
    query = f'INSERT INTO {table} ({col_str}) VALUES {values_str} ON CONFLICT DO NOTHING'
    async with pool.acquire() as conn:
        await conn.execute(query, *flat_vals)
    return len(rows)
