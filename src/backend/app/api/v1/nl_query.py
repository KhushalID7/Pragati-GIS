from fastapi import APIRouter, Depends, HTTPException, status
from typing import Dict, Any
import asyncpg
import time
import json

from app.core.database import get_db_pool
from app.core.dependencies import get_current_user
from app.models.schemas import NLQueryRequest
from app.services.nl_translation_service import nl_service

router = APIRouter()


def _assert_company_role(current_user: Dict[str, Any]) -> str:
    if current_user.get("role") != "company":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access restricted to companies only",
        )
    return str(current_user.get("sub"))

@router.post("/nl-to-weights")
async def nl_to_weights(
    request: NLQueryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool)
):
    user_id = _assert_company_role(current_user)
    start_time = time.time()

    parsed_json, validation_passed, retried = await nl_service.translate_query(
        request.query,
        domain=request.domain,
        history=request.history,
    )
    latency_ms = int((time.time() - start_time) * 1000)

    if not validation_passed or not parsed_json:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Failed to generate valid weights from query."
        )

    # Log to nl_query_log
    try:
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO nl_query_log 
                (user_id, raw_query, llm_model, generated_weights, validation_passed, retried, reasoning, latency_ms)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                """,
                user_id, request.query, nl_service.model, json.dumps(parsed_json), 
                validation_passed, retried, parsed_json.get("reasoning", ""), latency_ms
            )
    except Exception:
        pass # Ignore logging failures

    return {
        "generated_weights": {
            "weight_demographic": parsed_json.get("weight_demographic"),
            "weight_transport": parsed_json.get("weight_transport"),
            "weight_poi": parsed_json.get("weight_poi"),
            "weight_land_use": parsed_json.get("weight_land_use"),
            "weight_environmental": parsed_json.get("weight_environmental")
        },
        "decay_function": parsed_json.get("decay_function", "inverse"),
        "competitor_density_cap": parsed_json.get("competitor_density_cap", 5),
        "reasoning": parsed_json.get("reasoning", ""),
        "validation_passed": validation_passed,
        "retried": retried,
        "latency_ms": latency_ms
    }


@router.post("/nl-planner")
async def nl_planner(
    request: NLQueryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _assert_company_role(current_user)
    start_time = time.time()

    parsed_json, validation_passed, retried = await nl_service.translate_query(
        request.query,
        domain=request.domain,
        history=request.history,
    )
    latency_ms = int((time.time() - start_time) * 1000)

    if not validation_passed or not parsed_json:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Planner could not derive valid weights. Rephrase criteria with explicit priorities.",
        )

    generated_weights = {
        "weight_demographic": parsed_json.get("weight_demographic"),
        "weight_transport": parsed_json.get("weight_transport"),
        "weight_poi": parsed_json.get("weight_poi"),
        "weight_land_use": parsed_json.get("weight_land_use"),
        "weight_environmental": parsed_json.get("weight_environmental"),
    }

    dominant = max(
        generated_weights.items(),
        key=lambda item: float(item[1]) if item[1] is not None else 0.0,
    )[0].replace("weight_", "")

    planner_message = (
        f"Prioritize {dominant.replace('_', ' ')} first for {request.domain or 'the selected domain'}. "
        f"Use this profile to run discovery and then verify top cells using domain overview confidence and risk flags."
    )

    suggested_actions = [
        "Apply generated weights to active scoring profile",
        "Run discovery scan on current pin",
        "Review top-ranked domain context risks before decision",
    ]

    try:
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO nl_query_log
                (user_id, raw_query, llm_model, generated_weights, validation_passed, retried, reasoning, latency_ms)
                VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
                """,
                user_id,
                request.query,
                nl_service.model,
                json.dumps(parsed_json),
                validation_passed,
                retried,
                parsed_json.get("reasoning", ""),
                latency_ms,
            )
    except Exception:
        pass

    return {
        "planner_message": planner_message,
        "suggested_actions": suggested_actions,
        "generated_weights": generated_weights,
        "validation_passed": validation_passed,
        "retried": retried,
        "latency_ms": latency_ms,
        "reasoning": parsed_json.get("reasoning", ""),
    }
