from __future__ import annotations

import hashlib
import json
import time
from typing import Any, Dict, List, Optional

import asyncpg
import httpx
from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.core.config import settings
from app.models.schemas import (
    BusinessListingCreateRequest,
    BusinessListingResponse,
    CloudinarySignatureRequest,
    CloudinarySignatureResponse,
    LocationConsentRequest,
    NLQueryRequest,
    TicketCreateRequest,
    TicketResponse,
)
from app.services.ai_analyst_service import ai_analyst

router = APIRouter(prefix='/community')


def _require_auth_user(current_user: Dict[str, Any]) -> str:
    user_id = current_user.get('sub')
    if not user_id:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail='Invalid user token')
    return str(user_id)


def _require_role(current_user: Dict[str, Any], allowed: List[str]) -> str:
    user_id = _require_auth_user(current_user)
    role = str(current_user.get('role', 'user'))
    if role not in allowed:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail='Insufficient role permissions')
    return user_id


async def _moderate_ticket_text(text: str) -> Dict[str, Any]:
    lowered = text.lower()
    suspicious_keywords = ['fake', 'spam', 'xxx', 'kill', 'bomb', 'fraud']
    is_suspicious = any(word in lowered for word in suspicious_keywords)

    fallback = {
        'label': 'flagged' if is_suspicious else 'accepted',
        'confidence': 45.0 if is_suspicious else 82.0,
        'reason': 'Heuristic moderation. LLM unavailable or skipped.',
        'entities': {
            'categories': [],
            'place_names': [],
            'urgency': 'low' if not is_suspicious else 'high',
        },
    }

    if not settings.GROQ_API_KEY:
        return fallback

    prompt = (
        'Extract ticket intelligence as JSON with keys: label (accepted|flagged), '
        'confidence (0-100), reason, entities (categories array, place_names array, urgency). '
        'Use soft moderation: only flag when likely spam/abuse or very low credibility.'
    )
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            response = await client.post(
                'https://api.groq.com/openai/v1/chat/completions',
                headers={
                    'Authorization': f'Bearer {settings.GROQ_API_KEY}',
                    'Content-Type': 'application/json',
                },
                json={
                    'model': 'llama-3.3-70b-versatile',
                    'temperature': 0.1,
                    'response_format': {'type': 'json_object'},
                    'messages': [
                        {'role': 'system', 'content': prompt},
                        {'role': 'user', 'content': text},
                    ],
                },
            )
        if response.status_code != 200:
            return fallback

        raw = response.json()['choices'][0]['message']['content']
        parsed = json.loads(raw)
        label = parsed.get('label', 'accepted')
        if label not in ('accepted', 'flagged'):
            label = 'accepted'
        confidence = float(parsed.get('confidence', 75.0))
        confidence = max(0.0, min(100.0, confidence))
        reason = str(parsed.get('reason', 'LLM moderation result'))[:400]
        entities = parsed.get('entities') if isinstance(parsed.get('entities'), dict) else {}
        return {
            'label': label,
            'confidence': confidence,
            'reason': reason,
            'entities': entities,
        }
    except Exception:
        return fallback


@router.post('/listings', response_model=BusinessListingResponse)
async def create_listing(
    request: BusinessListingCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _require_role(current_user, ['user'])
    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            INSERT INTO small_business_listings
            (user_id, business_name, business_category, description, address_text, phone, latitude, longitude, geom)
            VALUES (
                            $1, $2, $3, $4, $5, $6, $7::double precision, $8::double precision,
                            CASE WHEN $7::double precision IS NOT NULL AND $8::double precision IS NOT NULL
                                THEN ST_SetSRID(ST_MakePoint($8::double precision, $7::double precision), 4326)
                ELSE NULL END
            )
            RETURNING id, business_name, business_category, description, address_text, phone,
                      latitude, longitude, is_verified, created_at
            """,
            user_id,
            request.business_name,
            request.business_category,
            request.description,
            request.address_text,
            request.phone,
            request.latitude,
            request.longitude,
        )

    return {
        'id': str(row['id']),
        'business_name': row['business_name'],
        'business_category': row['business_category'],
        'description': row['description'],
        'address_text': row['address_text'],
        'phone': row['phone'],
        'latitude': row['latitude'],
        'longitude': row['longitude'],
        'is_verified': bool(row['is_verified']),
        'created_at': row['created_at'].isoformat(),
    }


@router.get('/listings/search')
async def search_listings(
    q: str = Query(..., min_length=1, max_length=120),
    latitude: Optional[float] = Query(default=None),
    longitude: Optional[float] = Query(default=None),
    limit: int = Query(default=20, ge=1, le=100),
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    _require_auth_user(current_user)

    normalized = f"%{q.strip()}%"
    async with pool.acquire() as conn:
        registered = await conn.fetch(
            """
            SELECT id::text AS id,
                   business_name AS title,
                   business_category AS category,
                   address_text,
                   latitude,
                   longitude,
                   true AS is_registered,
                   created_at
            FROM small_business_listings
            WHERE business_name ILIKE $1 OR COALESCE(description, '') ILIKE $1 OR COALESCE(address_text, '') ILIKE $1
            ORDER BY created_at DESC
            LIMIT $2
            """,
            normalized,
            limit,
        )

        fallback = []
        remaining = max(0, limit - len(registered))
        if remaining > 0 and latitude is not None and longitude is not None:
            fallback = await conn.fetch(
                """
                SELECT id::text AS id,
                       poi_name AS title,
                       poi_type AS category,
                       NULL::text AS address_text,
                       ST_Y(geom) AS latitude,
                       ST_X(geom) AS longitude,
                       false AS is_registered,
                       ingested_at AS created_at
                FROM points_of_interest
                WHERE (poi_name ILIKE $1 OR COALESCE(poi_type, '') ILIKE $1)
                  AND ST_DWithin(
                    geom::geography,
                    ST_SetSRID(ST_MakePoint($3, $2), 4326)::geography,
                    10000
                  )
                ORDER BY ingested_at DESC
                LIMIT $4
                """,
                normalized,
                latitude,
                longitude,
                remaining,
            )

    items = [dict(r) for r in registered] + [dict(r) for r in fallback]
    return {'results': items}


@router.post('/tickets', response_model=TicketResponse)
async def create_ticket(
    request: TicketCreateRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _require_role(current_user, ['user'])

    moderation = await _moderate_ticket_text(request.description)

    async with pool.acquire() as conn:
        row = await conn.fetchrow(
            """
            INSERT INTO user_tickets
            (user_id, title, description, latitude, longitude, location_geom,
             image_url, image_public_id, moderation_label, moderation_confidence,
             moderation_reason, extracted_entities)
            VALUES (
                            $1, $2, $3, $4::double precision, $5::double precision,
                            CASE WHEN $4::double precision IS NOT NULL AND $5::double precision IS NOT NULL
                                THEN ST_SetSRID(ST_MakePoint($5::double precision, $4::double precision), 4326)
                ELSE NULL END,
              $6, $7, $8, $9, $10, $11::jsonb
            )
            RETURNING id, title, description, status, moderation_label, moderation_confidence,
                      moderation_reason, extracted_entities, image_url, latitude, longitude, created_at
            """,
            user_id,
            request.title,
            request.description,
            request.latitude,
            request.longitude,
            request.image_url,
            request.image_public_id,
            moderation['label'],
            moderation['confidence'],
            moderation['reason'],
            json.dumps(moderation.get('entities', {})),
        )

    extracted_entities = row['extracted_entities']
    if isinstance(extracted_entities, str):
        try:
            extracted_entities = json.loads(extracted_entities)
        except json.JSONDecodeError:
            extracted_entities = {}
    elif not isinstance(extracted_entities, dict):
        extracted_entities = {}

    return {
        'id': str(row['id']),
        'title': row['title'],
        'description': row['description'],
        'status': row['status'],
        'moderation_label': row['moderation_label'],
        'moderation_confidence': float(row['moderation_confidence']) if row['moderation_confidence'] is not None else None,
        'moderation_reason': row['moderation_reason'],
        'extracted_entities': extracted_entities,
        'image_url': row['image_url'],
        'latitude': row['latitude'],
        'longitude': row['longitude'],
        'created_at': row['created_at'].isoformat(),
    }


@router.get('/tickets/company-feed')
async def company_feed(
    limit: int = Query(default=50, ge=1, le=200),
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    _require_role(current_user, ['company'])

    async with pool.acquire() as conn:
        tickets = await conn.fetch(
            """
            SELECT id::text AS id, user_id::text AS user_id, title, description, status,
                   moderation_label, moderation_confidence, moderation_reason,
                   image_url, latitude, longitude, created_at
            FROM user_tickets
            ORDER BY created_at DESC
            LIMIT $1
            """,
            limit,
        )
        listings = await conn.fetch(
            """
            SELECT id::text AS id, user_id::text AS user_id, business_name, business_category,
                   description, address_text, latitude, longitude, is_verified, created_at
            FROM small_business_listings
            ORDER BY created_at DESC
            LIMIT $1
            """,
            max(10, min(limit, 100)),
        )

    return {
        'tickets': [dict(r) for r in tickets],
        'listings': [dict(r) for r in listings],
    }


@router.post('/location-consent')
async def save_location_consent(
    request: LocationConsentRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _require_role(current_user, ['user'])

    async with pool.acquire() as conn:
        await conn.execute(
            """
            INSERT INTO user_location_consents
            (user_id, consent_granted, latitude, longitude, accuracy_m)
            VALUES ($1, $2, $3, $4, $5)
            """,
            user_id,
            request.consent_granted,
            request.latitude,
            request.longitude,
            request.accuracy_m,
        )

    return {'saved': True}


@router.get('/top-contributors')
async def top_contributors(
    limit: int = Query(default=5, ge=1, le=20),
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    _require_auth_user(current_user)

    async with pool.acquire() as conn:
        rows = await conn.fetch(
            """
            WITH listing_counts AS (
              SELECT user_id::text AS user_id, COUNT(*)::int AS listings_count
              FROM small_business_listings
              GROUP BY user_id
            ),
            ticket_counts AS (
              SELECT user_id::text AS user_id, COUNT(*)::int AS tickets_count
              FROM user_tickets
              GROUP BY user_id
            ),
            merged AS (
              SELECT COALESCE(l.user_id, t.user_id) AS user_id,
                     COALESCE(l.listings_count, 0) AS listings_count,
                     COALESCE(t.tickets_count, 0) AS tickets_count
              FROM listing_counts l
              FULL OUTER JOIN ticket_counts t ON t.user_id = l.user_id
            )
            SELECT user_id,
                   listings_count,
                   tickets_count,
                   (listings_count + tickets_count) AS contribution_score
            FROM merged
            ORDER BY contribution_score DESC, tickets_count DESC, listings_count DESC
            LIMIT $1
            """,
            limit,
        )

    return {'contributors': [dict(r) for r in rows]}


@router.post('/cloudinary-signature', response_model=CloudinarySignatureResponse)
async def cloudinary_signature(
    request: CloudinarySignatureRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    _require_role(current_user, ['user'])

    cloud_name = settings.CLOUDINARY_CLOUD_NAME
    api_key = settings.CLOUDINARY_API_KEY
    api_secret = settings.CLOUDINARY_API_SECRET

    if not cloud_name or not api_key or not api_secret:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail='Cloudinary is not configured on backend',
        )

    timestamp = int(time.time())
    folder = request.folder.strip('/') or 'tickets'
    to_sign = f'folder={folder}&timestamp={timestamp}{api_secret}'
    signature = hashlib.sha1(to_sign.encode('utf-8')).hexdigest()

    return {
        'cloud_name': cloud_name,
        'api_key': api_key,
        'folder': folder,
        'timestamp': timestamp,
        'signature': signature,
    }

@router.post('/ai-search')
async def ai_geosearch(
    request: NLQueryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    """
    Consumer-facing AI search that helps users find and point to locations on the map.
    """
    _require_role(current_user, ['user'])
    
    result = await ai_analyst.execute_analyst_cycle(
        query=request.query, 
        history=request.history, 
        mode="user_search"
    )
    
    return result
