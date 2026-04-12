import httpx
import json
from typing import Dict, Any, Tuple, List, Optional
from app.core.config import settings

class NLTranslationService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.endpoint = "https://api.groq.com/openai/v1/chat/completions"
        self.model = "llama-3.3-70b-versatile"  # Using Groq Llama 3.3 for translation
        
        self.system_prompt = """
        You are a geospatial analysis assistant. Your job is to translate natural language queries into JSON weights to configure a location scoring model based on five data layers (demographic, transport, poi, land_use, environmental).
        
        Return exactly ONE valid JSON object with the following structure, and nothing else (no markdown wrapping, no extra text):
        {
          "weight_demographic": <number 0.05-0.5>,
          "weight_transport": <number 0.05-0.5>,
          "weight_poi": <number 0.05-0.5>,
          "weight_land_use": <number 0.05-0.5>,
          "weight_environmental": <number 0.05-0.5>,
          "decay_function": "<'inverse'|'gaussian'|'linear'>",
          "competitor_density_cap": <integer 1-30>,
          "reasoning": "<1-2 sentences explaining why you chose these weights based on the user's query>"
        }
        
        CRITICAL RULE: The five weights MUST sum to exactly 1.0. 
        """

    async def translate_query(
        self,
        query: str,
        retry_count: int = 0,
        domain: Optional[str] = None,
        history: Optional[List[Dict[str, str]]] = None,
    ) -> Tuple[Dict[str, Any], bool, bool]:
        """
        Translates query into weights. Returns (parsed_json, validation_passed, retried)
        """
        if not self.api_key:
            return {"error": "GROQ_API_KEY is missing from backend environment variables."}, False, False

        domain_context = f"Target domain is '{domain}'. Optimize criteria for this domain." if domain else ""
        messages = [{"role": "system", "content": f"{self.system_prompt}\n{domain_context}"}]

        if history:
            for item in history[-4:]:
                role = item.get("role", "user")
                content = item.get("content", "")
                if role in {"user", "assistant"} and content:
                    messages.append({"role": role, "content": content})

        messages.append({"role": "user", "content": query})
        
        if retry_count > 0:
            messages.append({"role": "user", "content": "Your previous response was invalid. Ensure weights sum to exactly 1.0 and return ONLY the raw JSON object."})

        async with httpx.AsyncClient() as client:
            response = await client.post(
                self.endpoint,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": self.model,
                    "messages": messages,
                    "temperature": 0.1,
                    "max_tokens": 500,
                    "response_format": {"type": "json_object"}  # Groq supports JSON mode
                },
                timeout=10.0
            )

        if response.status_code != 200:
            return {}, False, retry_count > 0

        data = response.json()
        raw_content = data["choices"][0]["message"]["content"]
        
        try:
            parsed = json.loads(raw_content)
        except json.JSONDecodeError:
            if retry_count == 0:
                return await self.translate_query(query, retry_count=1, domain=domain, history=history)
            return {}, False, True
            
        # Validation
        try:
            weights = [
                float(parsed.get("weight_demographic", 0)),
                float(parsed.get("weight_transport", 0)),
                float(parsed.get("weight_poi", 0)),
                float(parsed.get("weight_land_use", 0)),
                float(parsed.get("weight_environmental", 0))
            ]
            total = sum(weights)
            
            # Check range and sum
            in_range = all(0.05 <= w <= 0.5 for w in weights)
            sum_valid = abs(total - 1.0) < 0.005
            
            if not (in_range and sum_valid):
                if retry_count == 0:
                    return await self.translate_query(query, retry_count=1, domain=domain, history=history)
                return parsed, False, True
                
            return parsed, True, retry_count > 0
            
        except Exception:
            if retry_count == 0:
                return await self.translate_query(query, retry_count=1, domain=domain, history=history)
            return parsed, False, True

nl_service = NLTranslationService()
