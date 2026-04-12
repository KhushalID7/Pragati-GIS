from __future__ import annotations

import json
from pathlib import Path

import pandas as pd


RAW_DIR = Path(__file__).resolve().parents[1] / 'raw_data'
OUT_DIR = RAW_DIR / 'processed'
OUT_FILE = OUT_DIR / 'kaggle_city_features.json'


def _to_numeric(series: pd.Series) -> pd.Series:
    return pd.to_numeric(series, errors='coerce')


def _safe_mean(df: pd.DataFrame, columns: list[str]) -> float:
    for col in columns:
        if col in df.columns:
            values = _to_numeric(df[col]).dropna()
            if not values.empty:
                return float(values.mean())
    return 0.0


def _safe_median(df: pd.DataFrame, columns: list[str]) -> float:
    for col in columns:
        if col in df.columns:
            values = _to_numeric(df[col]).dropna()
            if not values.empty:
                return float(values.median())
    return 0.0


def _safe_count(df: pd.DataFrame, columns: list[str]) -> int:
    for col in columns:
        if col in df.columns:
            return int(df[col].dropna().shape[0])
    return int(df.shape[0])


def build_city_features() -> dict:
    city_info = pd.read_csv(RAW_DIR / 'city_info.csv')
    ahmedabad_real_estate = pd.read_csv(RAW_DIR / 'ahmedabad.csv')
    gandhinagar_restaurants = pd.read_csv(RAW_DIR / 'zomato_gandhinagar_data.csv')
    all_restaurants = pd.read_csv(RAW_DIR / 'All_Restaurant_Details.csv')
    aqi_hist = pd.read_csv(RAW_DIR / 'air_quality_historical.csv')

    ahmedabad_name = 'Ahmedabad'
    gandhinagar_name = 'Gandhinagar'

    city_rows = city_info.copy()
    city_rows.columns = [str(c).strip().lower() for c in city_rows.columns]

    def extract_city_row(city_name: str) -> pd.Series | None:
        if 'city' in city_rows.columns:
            match = city_rows[city_rows['city'].astype(str).str.lower() == city_name.lower()]
            if not match.empty:
                return match.iloc[0]
        return None

    ahmedabad_row = extract_city_row(ahmedabad_name)
    gandhinagar_row = extract_city_row(gandhinagar_name)

    ahmedabad_payload = {
        'city': ahmedabad_name,
        'population': float(ahmedabad_row.get('population', 0)) if ahmedabad_row is not None else 0.0,
        'population_growth_pct': float(ahmedabad_row.get('growth_rate', 0)) if ahmedabad_row is not None else 0.0,
        'median_property_price': _safe_median(
            ahmedabad_real_estate,
            ['price', 'price_inr', 'amount', 'cost', 'rent', 'total_price'],
        ),
        'avg_property_price': _safe_mean(
            ahmedabad_real_estate,
            ['price', 'price_inr', 'amount', 'cost', 'rent', 'total_price'],
        ),
        'restaurant_density_proxy': _safe_count(
            all_restaurants,
            ['restaurant_name', 'name', 'id'],
        ),
        'avg_aqi': _safe_mean(aqi_hist, ['aqi', 'air_quality_index']),
        'source_rows': int(ahmedabad_real_estate.shape[0] + all_restaurants.shape[0] + aqi_hist.shape[0]),
    }

    gandhinagar_payload = {
        'city': gandhinagar_name,
        'population': float(gandhinagar_row.get('population', 0)) if gandhinagar_row is not None else 0.0,
        'population_growth_pct': float(gandhinagar_row.get('growth_rate', 0)) if gandhinagar_row is not None else 0.0,
        'restaurant_density_proxy': _safe_count(
            gandhinagar_restaurants,
            ['name', 'restaurant_name', 'res_id', 'id'],
        ),
        'avg_restaurant_cost_proxy': _safe_mean(
            gandhinagar_restaurants,
            ['cost', 'average_cost_for_two', 'price'],
        ),
        'avg_aqi': _safe_mean(aqi_hist, ['aqi', 'air_quality_index']),
        'source_rows': int(gandhinagar_restaurants.shape[0] + aqi_hist.shape[0]),
    }

    return {
        'schema_version': 1,
        'cities': {
            'ahmedabad': ahmedabad_payload,
            'gandhinagar': gandhinagar_payload,
        },
    }


def main() -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    payload = build_city_features()
    OUT_FILE.write_text(json.dumps(payload, indent=2), encoding='utf-8')
    print(f'Wrote city features to {OUT_FILE}')


if __name__ == '__main__':
    main()
