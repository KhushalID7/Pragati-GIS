import asyncio
import logging
from pipeline.loader import insert_many, close_pool
from pipeline import aqi_upi, telecom, opencharge, openweather, ors

logging.basicConfig(level=logging.INFO, format='%(asctime)s %(levelname)s %(message)s')

async def main():
    try:
        # AQI & UPI
        try:
            aqi_rows = await aqi_upi.fetch_aqi()
            upi_rows = await aqi_upi.fetch_upi()
            await insert_many('aqi_stations', aqi_rows)
            await insert_many('upi_spending', upi_rows)
            logging.info(f'Inserted {len(aqi_rows)} AQI stations, {len(upi_rows)} UPI rows')
        except Exception as e:
            logging.error(f'AQI/UPI fetch error: {e}')

        # Telecom (OpenCelliD)
        try:
            telecom_rows = await telecom.fetch_opencellid()
            await insert_many('telecom_infrastructure', telecom_rows)
            logging.info(f'Inserted {len(telecom_rows)} telecom rows')
        except Exception as e:
            logging.error(f'Telecom fetch error: {e}')

        # EV chargers (OpenChargeMap)
        try:
            ev_rows = await opencharge.fetch_openchargemap()
            await insert_many('ev_infrastructure', ev_rows)
            logging.info(f'Inserted {len(ev_rows)} EV charger rows')
        except Exception as e:
            logging.error(f'EV charger fetch error: {e}')

        # Weather (OpenWeather)
        try:
            weather_rows = await openweather.fetch_openweather()
            await insert_many('weather_observations', weather_rows)
            logging.info(f'Inserted {len(weather_rows)} weather rows')
        except Exception as e:
            logging.error(f'Weather fetch error: {e}')

        # ORS isochrone (demo – store as JSON in a generic table if needed)
        try:
            iso_rows = await ors.fetch_ors_isochrone()
            # For now just log the result; you can create a table to store the GeoJSON if desired
            logging.info(f'Fetched ORS isochrone: {iso_rows}')
        except Exception as e:
            logging.error(f'ORS fetch error: {e}')
    finally:
        await close_pool()
        # Give SSL transports a tick to finish shutdown on Windows Proactor.
        await asyncio.sleep(0.1)

if __name__ == '__main__':
    asyncio.run(main())
