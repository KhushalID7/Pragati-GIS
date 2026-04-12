import json
import httpx
import googlemaps
import chromadb
from typing import Dict, Any, List, Optional, Tuple
from app.core.config import settings
from chromadb.utils import embedding_functions

class AIAnalystService:
    def __init__(self):
        self.api_key = settings.GROQ_API_KEY
        self.google_key = settings.GOOGLE_SOLAR_API_KEY
        self.model = "llama-3.3-70b-versatile"
        self.endpoint = "https://api.groq.com/openai/v1/chat/completions"
        
        # Setup Chroma and Google Maps
        try:
            emb_fn = embedding_functions.DefaultEmbeddingFunction()
            self.chroma_client = chromadb.PersistentClient(path="./chroma_db")
            self.kb_collection = self.chroma_client.get_or_create_collection(name="gis_knowledge", embedding_function=emb_fn)
        except Exception as e:
            print(f"CRITICAL: Failed to initialize GIS Knowledge Base: {e}")
            self.kb_collection = None
        
        if self.google_key:
            try:
                self.gmaps = googlemaps.Client(key=self.google_key)
            except Exception as e:
                print(f"WARNING: Failed to initialize Google Maps client: {e}")
                self.gmaps = None
        else:
            self.gmaps = None

        self.tools = [
            {
                "type": "function",
                "function": {
                    "name": "query_gis_knowledge_base",
                    "description": "Searches the internal GIS database for socioeconomic stats, demographics, and site data about specific areas in Ahmedabad or Gandhinagar.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "query": {"type": "string", "description": "The search query (e.g. 'UPI spending in Pincode 380001')"}
                        },
                        "required": ["query"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "search_location_on_map",
                    "description": "Searches for a specific place name using Google Maps and returns its coordinates.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "place_name": {"type": "string", "description": "The name of the place to search for (e.g. 'Ahmedabad Railway Station')"}
                        },
                        "required": ["place_name"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "set_map_focus",
                    "description": "Directly moves the map focus to specific coordinates.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "latitude": {"type": "number"},
                            "longitude": {"type": "number"},
                            "zoom": {"type": "integer", "default": 14}
                        },
                        "required": ["latitude", "longitude"]
                    }
                }
            },
            {
                "type": "function",
                "function": {
                    "name": "generate_analysis_weights",
                    "description": "Translates analysis criteria into scoring weights for the mapping engine.",
                    "parameters": {
                        "type": "object",
                        "properties": {
                            "weight_demographic": {"type": "number"},
                            "weight_transport": {"type": "number"},
                            "weight_poi": {"type": "number"},
                            "weight_land_use": {"type": "number"},
                            "weight_environmental": {"type": "number"},
                            "reasoning": {"type": "string"}
                        },
                        "required": ["weight_demographic", "weight_transport", "weight_poi", "weight_land_use", "weight_environmental", "reasoning"]
                    }
                }
            }
        ]

        self.system_prompt = """
        You are the Pragati GIS AI Analyst. You help users find optimal site locations by analyzing geographic data and controlling the map interface.
        
        GEOGRAPHIC FOCUS: Your primary expertise is Ahmedabad and Gandhinagar, Gujarat.
        
        STRICT RULES:
        1. Never narrate your tool calls (e.g., don't say "I will now call search_location"). 
        2. Never show internal function tags or raw JSON to the user.
        3. Use 'query_gis_knowledge_base' FIRST if you need stats like spending, RERA, or building density.
        4. If you find a location, use 'set_map_focus' to move the map.
        5. Your final response should be professional, concise, and explain the insights found from the tools.
        """

    async def execute_analyst_cycle(self, query: str, history: List[Dict[str, str]] = None, mode: str = "analyst") -> Dict[str, Any]:
        if mode == "user_search":
            sys_prompt = """
            You are the Pragati GIS Community Assistant. Your ONLY goal is to help users find specific locations or areas on the map.
            If a user asks for a place, use 'search_location_on_map'. 
            If they give coordinates, use 'set_map_focus'.
            
            RULES:
            1. Never narrate tool calls.
            2. Never mention internal stats, RAG data, or weights.
            3. Your response should be friendly and confirm the location found.
            """
            # Filter tools for user mode
            active_tools = [t for t in self.tools if t["function"]["name"] in ["search_location_on_map", "set_map_focus"]]
        else:
            sys_prompt = self.system_prompt
            active_tools = self.tools

        messages = [{"role": "system", "content": sys_prompt}]
        if history:
            valid_history = [m for m in history if m.get("role") in ["user", "assistant"]]
            messages.extend(valid_history[-6:])
        
        messages.append({"role": "user", "content": query})

        async with httpx.AsyncClient() as client:
            resp = await client.post(
                self.endpoint,
                headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                json={
                    "model": self.model,
                    "messages": messages,
                    "tools": active_tools,
                    "tool_choice": "auto",
                    "temperature": 0.1
                },
                timeout=20.0
            )
            
            data = resp.json()
            if "choices" not in data:
                return {"planner_message": "Analyst is currently unavailable.", "actions": []}
                
            assistant_msg = data["choices"][0]["message"]
            actions = []
            
            if assistant_msg.get("tool_calls"):
                messages.append(assistant_msg)
                
                for tool_call in assistant_msg["tool_calls"]:
                    fn_name = tool_call["function"]["name"]
                    args = json.loads(tool_call["function"]["arguments"])
                    tool_result = "Action performed."

                    if fn_name == "query_gis_knowledge_base" and mode == "analyst":
                        if self.kb_collection:
                            search_res = self.kb_collection.query(query_texts=[args["query"]], n_results=3)
                            tool_result = json.dumps(search_res["documents"])
                        else:
                            tool_result = "Knowledge base is currently unavailable. Please try again later."
                    
                    elif fn_name == "search_location_on_map":
                        if self.gmaps:
                            res = self.gmaps.geocode(args["place_name"])
                            if res:
                                loc = res[0]["geometry"]["location"]
                                actions.append({"type": "set_focus", "lat": loc["lat"], "lng": loc["lng"]})
                                tool_result = f"Found location: lat={loc['lat']}, lng={loc['lng']}"
                            else:
                                tool_result = "Location not found."
                    
                    elif fn_name == "set_map_focus":
                        actions.append({
                            "type": "set_focus", 
                            "lat": args["latitude"], 
                            "lng": args["longitude"], 
                            "zoom": args.get("zoom", 14)
                        })
                        tool_result = f"Focused map on {args['latitude']}, {args['longitude']}"
                    
                    elif fn_name == "generate_analysis_weights" and mode == "analyst":
                        actions.append({"type": "update_weights", "weights": args})
                        tool_result = "Weights generated and applied."

                    messages.append({
                        "role": "tool",
                        "tool_call_id": tool_call["id"],
                        "name": fn_name,
                        "content": tool_result
                    })

                final_resp = await client.post(
                    self.endpoint,
                    headers={"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"},
                    json={"model": self.model, "messages": messages},
                    timeout=20.0
                )
                final_data = final_resp.json()
                final_message = final_data["choices"][0]["message"]["content"]
            else:
                final_message = assistant_msg["content"]

            return {
                "planner_message": final_message,
                "actions": actions
            }

ai_analyst = AIAnalystService()
