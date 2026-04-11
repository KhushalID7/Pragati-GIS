from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import jwt, JWTError
from app.core.config import settings
from typing import Dict, Any

security = HTTPBearer()

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> Dict[str, Any]:
    """
    Validates Supabase JWT Token
    """
    token = credentials.credentials
    try:
        # Note: Supabase signs JWTs using HS256
        payload = jwt.decode(
            token,
            settings.SUPABASE_JWT_SECRET,
            algorithms=["HS256"],
            options={"verify_aud": False} # Supabase aud usually depends on role, ignoring for simplicity
        )
        
        # Ensure role is available
        user_meta = payload.get("user_metadata", {})
        payload["role"] = user_meta.get("role", "user") # defaults to user
        
        return payload
    except JWTError as e:
        print(f"JWT Verification failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Auth error: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )
