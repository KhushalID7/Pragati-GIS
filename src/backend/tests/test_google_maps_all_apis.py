import asyncio
import json
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Any

import httpx


def load_env() -> None:
    env_path = Path(__file__).resolve().parent.parent / ".env"
    if not env_path.exists():
        return

    for raw_line in env_path.read_text(encoding="utf-8").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        os.environ[key.strip()] = value.strip().strip('"').strip("'")


@dataclass
class APITestCase:
    name: str
    method: str
    url: str
    params: dict[str, Any] | None = None
    json_body: dict[str, Any] | None = None
    headers: dict[str, str] | None = None
    direct_http: bool = True
    note: str = ""


def sample_coords() -> tuple[float, float]:
    # Ahmedabad, India
    return 23.0225, 72.5714


def build_test_cases(api_key: str) -> list[APITestCase]:
    lat, lng = sample_coords()

    return [
        APITestCase(
            name="Address Validation API",
            method="POST",
            url="https://addressvalidation.googleapis.com/v1:validateAddress",
            params={"key": api_key},
            json_body={
                "address": {
                    "regionCode": "IN",
                    "addressLines": ["CG Road", "Ahmedabad", "Gujarat"],
                }
            },
        ),
        APITestCase(
            name="Aerial View API",
            method="GET",
            url="https://aerialview.googleapis.com/v1/videos:lookupVideo",
            params={"key": api_key, "address": "Ahmedabad, Gujarat, India"},
        ),
        APITestCase(
            name="Air Quality API",
            method="POST",
            url="https://airquality.googleapis.com/v1/currentConditions:lookup",
            params={"key": api_key},
            json_body={
                "location": {"latitude": lat, "longitude": lng},
                "languageCode": "en",
            },
        ),
        APITestCase(
            name="Directions API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/directions/json",
            params={
                "origin": "Ahmedabad",
                "destination": "Gandhinagar",
                "key": api_key,
            },
        ),
        APITestCase(
            name="Distance Matrix API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/distancematrix/json",
            params={
                "origins": "Ahmedabad",
                "destinations": "Gandhinagar",
                "key": api_key,
            },
        ),
        APITestCase(
            name="Geocoding API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/geocode/json",
            params={"address": "Ahmedabad, India", "key": api_key},
        ),
        APITestCase(
            name="Geolocation API",
            method="POST",
            url="https://www.googleapis.com/geolocation/v1/geolocate",
            params={"key": api_key},
            json_body={"considerIp": True},
        ),
        APITestCase(
            name="Map Management API",
            method="GET",
            url="https://mapmanagement.googleapis.com/v1/projects/-/maps",
            params={"key": api_key},
            note="Usually requires Cloud project IAM/OAuth; key-only may be rejected.",
        ),
        APITestCase(
            name="Map Tiles API",
            method="POST",
            url="https://tile.googleapis.com/v1/createSession",
            params={"key": api_key},
            json_body={
                "mapType": "roadmap",
                "language": "en-US",
                "region": "IN",
            },
        ),
        APITestCase(
            name="Maps 3D SDK for Android",
            method="N/A",
            url="",
            direct_http=False,
            note="Client SDK feature. Validate by Android runtime integration, not REST.",
        ),
        APITestCase(
            name="Maps 3D SDK for iOS",
            method="N/A",
            url="",
            direct_http=False,
            note="Client SDK feature. Validate by iOS runtime integration, not REST.",
        ),
        APITestCase(
            name="Maps Elevation API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/elevation/json",
            params={"locations": f"{lat},{lng}", "key": api_key},
        ),
        APITestCase(
            name="Maps Embed API",
            method="GET",
            url="https://www.google.com/maps/embed/v1/place",
            params={"q": "Ahmedabad", "key": api_key},
            note="Response is embeddable HTML content.",
        ),
        APITestCase(
            name="Maps Grounding Lite API",
            method="N/A",
            url="",
            direct_http=False,
            note="Grounding Lite is generally consumed through AI model tooling, not standalone Maps REST endpoint.",
        ),
        APITestCase(
            name="Maps JavaScript API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/js",
            params={"key": api_key, "libraries": "places"},
            note="Returns JavaScript bootstrap payload.",
        ),
        APITestCase(
            name="Maps Platform Datasets API",
            method="GET",
            url="https://mapsplatformdatasets.googleapis.com/v1/datasets",
            params={"key": api_key},
            note="May require extra IAM scopes or OAuth.",
        ),
        APITestCase(
            name="Maps SDK for Android",
            method="N/A",
            url="",
            direct_http=False,
            note="Client SDK feature. Validate in Android app build/run.",
        ),
        APITestCase(
            name="Maps SDK for iOS",
            method="N/A",
            url="",
            direct_http=False,
            note="Client SDK feature. Validate in iOS app build/run.",
        ),
        APITestCase(
            name="Maps Static API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/staticmap",
            params={"center": "Ahmedabad", "zoom": 12, "size": "600x300", "key": api_key},
            note="Returns image bytes.",
        ),
        APITestCase(
            name="Navigation SDK",
            method="N/A",
            url="",
            direct_http=False,
            note="Client SDK feature for mobile nav sessions.",
        ),
        APITestCase(
            name="Places Aggregate API",
            method="POST",
            url="https://places.googleapis.com/v1/places:searchText",
            params={"key": api_key},
            headers={"X-Goog-FieldMask": "places.displayName,places.formattedAddress"},
            json_body={"textQuery": "cafes in Ahmedabad"},
            note="Using a lightweight aggregate-style query via Places v1 search.",
        ),
        APITestCase(
            name="Places API (Legacy)",
            method="GET",
            url="https://maps.googleapis.com/maps/api/place/nearbysearch/json",
            params={
                "location": f"{lat},{lng}",
                "radius": 1500,
                "keyword": "restaurant",
                "key": api_key,
            },
        ),
        APITestCase(
            name="Places API (New)",
            method="POST",
            url="https://places.googleapis.com/v1/places:searchText",
            params={"key": api_key},
            headers={"X-Goog-FieldMask": "places.displayName,places.location"},
            json_body={"textQuery": "EV charging stations in Ahmedabad"},
        ),
        APITestCase(
            name="Places UI Kit",
            method="N/A",
            url="",
            direct_http=False,
            note="UI Kit is a frontend component library, validated in web/mobile UI runtime.",
        ),
        APITestCase(
            name="Pollen API",
            method="GET",
            url="https://pollen.googleapis.com/v1/forecast:lookup",
            params={"key": api_key, "location.latitude": lat, "location.longitude": lng},
        ),
        APITestCase(
            name="Roads API",
            method="GET",
            url="https://roads.googleapis.com/v1/nearestRoads",
            params={"points": f"{lat},{lng}", "key": api_key},
        ),
        APITestCase(
            name="Route Optimization API",
            method="POST",
            url="https://routeoptimization.googleapis.com/v1/projects/PROJECT_ID:optimizeTours",
            params={"key": api_key},
            json_body={"model": {}},
            note="Replace PROJECT_ID to fully test; often requires OAuth/service account.",
        ),
        APITestCase(
            name="Routes API",
            method="POST",
            url="https://routes.googleapis.com/directions/v2:computeRoutes",
            params={"key": api_key},
            headers={"X-Goog-FieldMask": "routes.duration,routes.distanceMeters"},
            json_body={
                "origin": {"location": {"latLng": {"latitude": lat, "longitude": lng}}},
                "destination": {
                    "location": {"latLng": {"latitude": 23.2156, "longitude": 72.6369}}
                },
                "travelMode": "DRIVE",
            },
        ),
        APITestCase(
            name="Solar API",
            method="GET",
            url="https://solar.googleapis.com/v1/buildingInsights:findClosest",
            params={"key": api_key, "location.latitude": lat, "location.longitude": lng},
        ),
        APITestCase(
            name="Street View Publish API",
            method="GET",
            url="https://streetviewpublish.googleapis.com/v1/photo",
            params={"key": api_key},
            note="Publish API typically requires OAuth 2.0 user auth and proper resource IDs.",
        ),
        APITestCase(
            name="Street View Static API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/streetview",
            params={"size": "600x300", "location": "Ahmedabad", "key": api_key},
            note="Returns image bytes.",
        ),
        APITestCase(
            name="Time Zone API",
            method="GET",
            url="https://maps.googleapis.com/maps/api/timezone/json",
            params={"location": f"{lat},{lng}", "timestamp": 1710000000, "key": api_key},
        ),
        APITestCase(
            name="Weather API",
            method="GET",
            url="https://weather.googleapis.com/v1/currentConditions:lookup",
            params={"key": api_key, "location.latitude": lat, "location.longitude": lng},
        ),
        APITestCase(
            name="Telemetry API",
            method="N/A",
            url="",
            direct_http=False,
            note="Telemetry is generally tied to Navigation SDK and fleet workflows, not simple key-only REST smoke calls.",
        ),
    ]


def compact_payload_preview(payload: Any, depth: int = 0) -> Any:
    if depth > 2:
        return "..."

    if isinstance(payload, dict):
        trimmed: dict[str, Any] = {}
        for key, value in list(payload.items())[:8]:
            trimmed[key] = compact_payload_preview(value, depth + 1)
        if len(payload) > 8:
            trimmed["_truncated_keys"] = len(payload) - 8
        return trimmed

    if isinstance(payload, list):
        items = [compact_payload_preview(item, depth + 1) for item in payload[:3]]
        if len(payload) > 3:
            items.append({"_truncated_items": len(payload) - 3})
        return items

    if isinstance(payload, str):
        return payload[:300]

    return payload


async def run_case(client: httpx.AsyncClient, case: APITestCase) -> dict[str, Any]:
    if not case.direct_http:
        return {
            "api": case.name,
            "status": "N/A",
            "http_status": None,
            "note": case.note,
            "preview": None,
        }

    try:
        if case.method == "GET":
            response = await client.get(case.url, params=case.params, headers=case.headers)
        else:
            response = await client.post(
                case.url,
                params=case.params,
                headers=case.headers,
                json=case.json_body,
            )

        preview: Any
        content_type = response.headers.get("content-type", "")

        if "application/json" in content_type:
            try:
                preview = compact_payload_preview(response.json())
            except ValueError:
                preview = response.text[:400]
        elif content_type.startswith("image/"):
            preview = {"bytes": len(response.content), "content_type": content_type}
        else:
            preview = response.text[:400]

        status = "PASS" if response.status_code < 400 else "FAIL"
        return {
            "api": case.name,
            "status": status,
            "http_status": response.status_code,
            "note": case.note,
            "preview": preview,
        }
    except Exception as exc:  # noqa: BLE001
        return {
            "api": case.name,
            "status": "ERROR",
            "http_status": None,
            "note": case.note,
            "preview": str(exc),
        }


async def main() -> None:
    load_env()

    api_key = os.getenv("GOOGLE_MAPS_API_KEY") or os.getenv("GOOGLE_SOLAR_API_KEY")
    if not api_key or "your-" in api_key.lower():
        print("Missing a valid Google Maps API key in GOOGLE_MAPS_API_KEY or GOOGLE_SOLAR_API_KEY")
        return

    test_cases = build_test_cases(api_key)

    async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
        results = []
        for case in test_cases:
            results.append(await run_case(client, case))

    pass_count = sum(1 for r in results if r["status"] == "PASS")
    fail_count = sum(1 for r in results if r["status"] == "FAIL")
    error_count = sum(1 for r in results if r["status"] == "ERROR")
    na_count = sum(1 for r in results if r["status"] == "N/A")

    print("\n=== GOOGLE MAPS PLATFORM FULL SMOKE TEST ===")
    print(
        json.dumps(
            {
                "summary": {
                    "total": len(results),
                    "pass": pass_count,
                    "fail": fail_count,
                    "error": error_count,
                    "not_applicable": na_count,
                },
                "results": results,
            },
            indent=2,
            ensure_ascii=True,
        )
    )


if __name__ == "__main__":
    asyncio.run(main())