from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from app.core.config import settings
from typing import Dict, Any, Optional
import logging
import time

import httpx

security = HTTPBearer()
logger = logging.getLogger(__name__)

# Simple in-process JWKS cache per issuer.
_JWKS_CACHE: Dict[str, Dict[str, Any]] = {}
_JWKS_CACHE_TTL_SECONDS = 3600


def _get_issuer(token: str) -> Optional[str]:
    try:
        claims = jwt.get_unverified_claims(token)
        iss = claims.get('iss')
        return str(iss).rstrip('/') if iss else None
    except Exception:
        return None


def _fetch_jwks(issuer: str) -> Dict[str, Any]:
    now = time.time()
    cached = _JWKS_CACHE.get(issuer)
    if cached and now - float(cached['ts']) < _JWKS_CACHE_TTL_SECONDS:
        return cached['jwks']

    jwks_url = f"{issuer}/.well-known/jwks.json"
    with httpx.Client(timeout=10.0) as client:
        resp = client.get(jwks_url)
        resp.raise_for_status()
        jwks = resp.json()

    if not isinstance(jwks, dict) or not isinstance(jwks.get('keys'), list):
        raise JWTError('Invalid JWKS response format')

    _JWKS_CACHE[issuer] = {'ts': now, 'jwks': jwks}
    return jwks


def _resolve_jwk_for_token(token: str, header: Dict[str, Any]) -> Dict[str, Any]:
    issuer = _get_issuer(token)
    if not issuer:
        raise JWTError('Token issuer (iss) missing')
    jwks = _fetch_jwks(issuer)
    kid = header.get('kid')
    alg = header.get('alg')

    for key in jwks.get('keys', []):
        if key.get('kid') == kid and key.get('alg') in (alg, None):
            return key
    raise JWTError('Matching JWK not found for token')

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    """
    Validates Supabase JWT Token
    """
    token = credentials.credentials
    try:
        header = jwt.get_unverified_header(token)
        alg = header.get('alg')

        if alg == 'HS256':
            payload = jwt.decode(
                token,
                settings.SUPABASE_JWT_SECRET,
                algorithms=['HS256'],
                options={'verify_aud': False},
            )
        elif alg in ('RS256', 'ES256'):
            jwk = _resolve_jwk_for_token(token, header)
            payload = jwt.decode(
                token,
                jwk,
                algorithms=[alg],
                options={'verify_aud': False},
            )
        else:
            raise JWTError(f'Unsupported JWT algorithm: {alg}')
        
        # Resolve app role: prefer explicit custom role metadata over generic Supabase JWT role.
        user_meta = payload.get('user_metadata', {}) or payload.get('raw_user_meta_data', {}) or {}
        app_meta = payload.get('app_metadata', {}) or {}
        jwt_role = payload.get('role')
        metadata_role = app_meta.get('role') or user_meta.get('role')

        if metadata_role in ('company', 'user'):
            payload['role'] = metadata_role
        elif jwt_role in ('company', 'user'):
            payload['role'] = jwt_role
        else:
            # Supabase typically uses 'authenticated'/'anon' for JWT role claims.
            payload['role'] = 'user'
        
        return payload
    except JWTError as e:
        logger.warning('JWT verification failed: %s', e)
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Auth error: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
