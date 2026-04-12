import re
from typing import Dict, Any, Optional

def normalize_text(text: Optional[str]) -> str:
    """Basic text normalization."""
    if not text:
        return ""
    # Remove extra spaces, convert to lowercase
    return " ".join(text.split()).lower()

def validate_coordinates(lat: float, lon: float) -> bool:
    """
    Ensures coordinates are within the approximate bounding box of India.
    Lat: 6.5 to 37.6, Lon: 68.1 to 97.4
    """
    return 6.5 <= lat <= 37.6 and 68.1 <= lon <= 97.4

def clean_phone(phone: Optional[str]) -> str:
    """Cleans phone numbers to a standard format."""
    if not phone:
        return ""
    # Remove non-numeric
    return re.sub(r'\D', '', phone)

def preprocess_poi(row: Dict[str, Any]) -> Dict[str, Any]:
    """Preprocesses a POI row before insertion."""
    return {
        "name": normalize_text(row.get("name") or row.get("Hotel Name")),
        "category": normalize_text(row.get("category") or "restaurant"),
        "address": row.get("address") or row.get("Address") or row.get("Detailed Address"),
        "rating": float(row.get("Rating (5)") or 0),
        "price_level": len(str(row.get("Price (2)") or "")) if row.get("Price (2)") else None
    }
