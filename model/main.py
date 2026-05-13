from fastapi import FastAPI, Header, HTTPException, Depends
from pydantic import BaseModel
import numpy as np
import pandas as pd
from catboost import CatBoostClassifier
import os
from typing import Optional
import logging
from datetime import datetime

# Setup logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Load models
level1_model = CatBoostClassifier()
level1_model.load_model("models/level1_catboost.cbm")

level2_models = {
    0: CatBoostClassifier().load_model("models/level2_cat0.cbm"),
    1: CatBoostClassifier().load_model("models/level2_cat1.cbm"),
    2: CatBoostClassifier().load_model("models/level2_cat2.cbm")
}

app = FastAPI(title="Milk Withdrawal Prediction API")

# API Key from environment variable
API_KEY = os.getenv("API_KEY", "default-api-key-change-in-production")

def verify_api_key(x_api_key: Optional[str] = Header(None)):
    """Verify API key from request header"""
    if not x_api_key:
        raise HTTPException(
            status_code=401,
            detail="API key missing. Please provide X-API-Key header."
        )
    if x_api_key != API_KEY:
        raise HTTPException(
            status_code=403,
            detail="Invalid API key."
        )
    return x_api_key

class WithdrawalInput(BaseModel):
    breed: str
    weight_kg: float
    age_years: float
    lactation_stage: str
    milk_yield_l_per_day: float
    drug_name: str
    dose_mg_per_kg: float
    number_of_doses: float
    dose_interval_h: float
    total_dose_mg: float
    Vd_L_per_kg: float
    k_elim_per_h: float
    C0_mg_per_L: float
    milk_plasma_ratio: float
    mrL_milk_ug_per_L: float
    mrL_meat_ug_per_kg: float
    animal_type: str
    Infection: str
    route_of_administration: str
    half_life_h_log: float

cat_cols = [
    "breed", "lactation_stage", "drug_name", "animal_type",
    "Infection", "route_of_administration"
]

@app.get("/")
def root():
    """Health check endpoint"""
    logger.info(f"[Model API] Root endpoint accessed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    return {
        "status": "healthy",
        "service": "Milk Withdrawal Prediction API",
        "message": "API is running. Use /docs for API documentation."
    }

@app.get("/health")
def health_check():
    """Health check endpoint"""
    logger.info(f"[Model API] Health check accessed at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    return {"status": "healthy"}

@app.post("/predict")
def predict_withdrawal(data: WithdrawalInput, api_key: str = Depends(verify_api_key)):
    """
    Predict milk withdrawal period based on treatment data
    """
    try:
        # Log incoming request
        logger.info("=" * 80)
        logger.info(f"[Model API] 🚀 Prediction Request Received at {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        logger.info("=" * 80)
        logger.info(f"[Model API] Request Data:")
        logger.info(f"  - Drug Name: {data.drug_name}")
        logger.info(f"  - Animal Type: {data.animal_type}")
        logger.info(f"  - Breed: {data.breed}")
        logger.info(f"  - Weight (kg): {data.weight_kg}")
        logger.info(f"  - Age (years): {data.age_years}")
        logger.info(f"  - Lactation Stage: {data.lactation_stage}")
        logger.info(f"  - Dose (mg/kg): {data.dose_mg_per_kg}")
        logger.info(f"  - Number of Doses: {data.number_of_doses}")
        logger.info(f"  - Total Dose (mg): {data.total_dose_mg}")
        logger.info(f"  - Infection: {data.Infection}")
        logger.info(f"  - Route: {data.route_of_administration}")
        logger.info(f"  - Milk Yield (L/day): {data.milk_yield_l_per_day}")
        
        # Convert to DataFrame
        df = pd.DataFrame([data.dict()])
        logger.info(f"[Model API] DataFrame created with shape: {df.shape}")
        logger.info(f"[Model API] DataFrame columns: {list(df.columns)}")

        # Remove category_target if present
        if "category_target" in df.columns:
            df = df.drop(columns=["category_target"])
            logger.info("[Model API] Removed 'category_target' column")

        # Level 1 prediction (category)
        logger.info("[Model API] Running Level 1 model (category prediction)...")
        cat_pred = int(level1_model.predict(df)[0])
        logger.info(f"[Model API] ✅ Level 1 Prediction - Category: {cat_pred}")

        # Level 2 prediction (withdrawal days)
        logger.info(f"[Model API] Running Level 2 model (category {cat_pred})...")
        level2_model = level2_models.get(cat_pred)
        if not level2_model:
            logger.error(f"[Model API] ❌ Level 2 model not found for category {cat_pred}")
            raise HTTPException(
                status_code=500,
                detail=f"Model error: No level 2 model found for category {cat_pred}"
            )
        
        final_pred = int(level2_model.predict(df)[0])
        logger.info(f"[Model API] ✅ Level 2 Prediction - Withdrawal Days: {final_pred}")

        # Prepare response
        response = {
            "predicted_category": cat_pred,
            "predicted_withdrawal_days": final_pred
        }
        
        logger.info("=" * 80)
        logger.info(f"[Model API] ✅ Prediction Complete")
        logger.info(f"[Model API] Response: {response}")
        logger.info("=" * 80)
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[Model API] ❌ Error during prediction: {str(e)}")
        logger.error(f"[Model API] Error type: {type(e).__name__}")
        import traceback
        logger.error(f"[Model API] Traceback: {traceback.format_exc()}")
        raise HTTPException(
            status_code=500,
            detail=f"Prediction error: {str(e)}"
        )

'''
{
  "breed": "Holstein",
  "weight_kg": 450,
  "age_years": 4,
  "lactation_stage": "Mid",
  "milk_yield_l_per_day": 18.5,
  "drug_name": "Ceftiofur",
  "dose_mg_per_kg": 2.5,
  "number_of_doses": 3,
  "dose_interval_h": 12,
  "total_dose_mg": 3000,
  "Vd_L_per_kg": 0.7,
  "k_elim_per_h": 0.05,
  "C0_mg_per_L": 1.2,
  "milk_plasma_ratio": 0.3,
  "mrL_milk_ug_per_L": 200,
  "mrL_meat_ug_per_kg": 500,
  "animal_type": "Cow",
  "Infection": "Mastitis",
  "route_of_administration": "IM",
  "half_life_h_log": 2.3
}

'''