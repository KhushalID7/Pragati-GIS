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
    # Build column list from first row keys
    columns = list(rows[0].keys())
    col_str = ','.join(f'"{c}"' for c in columns)
    # Build placeholders per row, incrementing across rows
    placeholders = []
    flat_vals = []
    for row_idx, row in enumerate(rows):
        start = row_idx * len(columns) + 1
        row_ph = ','.join(f'${i}' for i in range(start, start + len(columns)))
        placeholders.append(f'({row_ph})')
        flat_vals.extend(row[c] for c in columns)
    values_str = ','.join(placeholders)
    query = f'INSERT INTO {table} ({col_str}) VALUES {values_str} ON CONFLICT DO NOTHING'
    async with pool.acquire() as conn:
        await conn.execute(query, *flat_vals)
    return len(rows)
