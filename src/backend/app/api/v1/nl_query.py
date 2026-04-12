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


from app.services.ai_analyst_service import ai_analyst

@router.post("/nl-planner")
async def nl_planner(
    request: NLQueryRequest,
    current_user: Dict[str, Any] = Depends(get_current_user),
    pool: asyncpg.Pool = Depends(get_db_pool),
):
    user_id = _assert_company_role(current_user)
    start_time = time.time()

    try:
        analyst_result = await ai_analyst.execute_analyst_cycle(
            request.query,
            history=request.history,
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=f"Analyst encountered an error: {str(e)}",
        )

    latency_ms = int((time.time() - start_time) * 1000)

    # Standardize weights if generated
    generated_weights = None
    for action in analyst_result.get("actions", []):
        if action["type"] == "update_weights":
            generated_weights = action["weights"]
            # Remove reasoning from weights dict for frontend compatibility
            if "reasoning" in generated_weights:
                del generated_weights["reasoning"]

    # Log to nl_query_log
    try:
        async with pool.acquire() as conn:
            await conn.execute(
                """
                INSERT INTO nl_query_log
                (user_id, raw_query, llm_model, generated_weights, validation_passed, reasoning, latency_ms)
                VALUES ($1, $2, $3, $4, $5, $6, $7)
                """,
                user_id,
                request.query,
                ai_analyst.model,
                json.dumps(generated_weights) if generated_weights else None,
                True,
                analyst_result["planner_message"][:1000],
                latency_ms,
            )
    except Exception:
        pass

    return {
        "planner_message": analyst_result["planner_message"],
        "actions": analyst_result.get("actions", []),
        "generated_weights": generated_weights,
        "latency_ms": latency_ms,
    }
