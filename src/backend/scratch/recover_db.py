import asyncio
import asyncpg
import os
from dotenv import load_dotenv

load_dotenv()

async def recover():
    conn = await asyncpg.connect(os.getenv("DATABASE_URL"))
    try:
        sql = """
        INSERT INTO spatial_ref_sys (srid, auth_name, auth_srid, srtext, proj4text) 
        SELECT 4326, 'EPSG', 4326, 
        'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563,AUTHORITY["EPSG","7030"]],AUTHORITY["EPSG","6326"]],PRIMEM["Greenwich",0,AUTHORITY["EPSG","8901"]],UNIT["degree",0.0174532925199433,AUTHORITY["EPSG","9122"]],AUTHORITY["EPSG","4326"]]', 
        '+proj=longlat +datum=WGS84 +no_defs'
        WHERE NOT EXISTS (SELECT 1 FROM spatial_ref_sys WHERE srid = 4326);
        """
        await conn.execute(sql)
        count = await conn.fetchval("SELECT count(*) FROM spatial_ref_sys WHERE srid = 4326")
        print(f"DATABASE RECOVERY SUCCESS: SRID 4326 COUNT = {count}")
    except Exception as e:
        print(f"DATABASE RECOVERY FAILED: {e}")
    finally:
        await conn.close()

if __name__ == "__main__":
    asyncio.run(recover())
