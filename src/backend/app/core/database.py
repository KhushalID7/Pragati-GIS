import asyncpg
from typing import Optional
from app.core.config import settings

class Database:
    def __init__(self):
        self.pool: Optional[asyncpg.Pool] = None

    async def connect(self):
        if not self.pool:
            self.pool = await asyncpg.create_pool(
                dsn=settings.DATABASE_URL,
                min_size=2,
                max_size=60,
                command_timeout=60,
            )

    async def disconnect(self):
        if self.pool:
            await self.pool.close()

db = Database()

async def get_db_pool() -> asyncpg.Pool:
    if not db.pool:
        await db.connect()
    return db.pool
