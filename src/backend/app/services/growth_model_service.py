import os
import pickle
from typing import Optional
from app.core.config import settings

class GrowthModelService:
    def __init__(self):
        self.model_path = settings.GROWTH_MODEL_PATH
        self.model = None

    def load_model(self):
        if os.path.exists(self.model_path):
            with open(self.model_path, 'rb') as f:
                self.model = pickle.load(f)
            print("Growth model loaded successfully.")
        else:
            print(f"Warning: Growth model not found at {self.model_path}. Predict will fail.")

    def predict_growth(self, features: list) -> Optional[float]:
        if not self.model:
            return None
        # Example format expectation: [[pop_density, literacy, income, highway_dist, zone_type]]
        try:
            prediction = self.model.predict([features])
            return float(prediction[0])
        except Exception as e:
            print(f"Prediction failed: {e}")
            return None

growth_service = GrowthModelService()
