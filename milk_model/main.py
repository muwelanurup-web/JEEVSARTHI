import os
from fastapi import FastAPI, HTTPException, Header, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional
from predict_utils import make_prediction

app = FastAPI(title="Milk Model Predictor", version="1.0.0")

# API Key from environment variable
API_KEY = os.getenv("MILK_MODEL_API_KEY", "")

# CORS Configuration - Allow specific origins in production
allowed_origins_str = os.getenv(
    "ALLOWED_ORIGINS",
    "http://localhost:5000,http://localhost:8000,https://jeevsarthi-server.onrender.com"
)
allowed_origins = [origin.strip() for origin in allowed_origins_str.split(",")]

# In development, allow all origins if no API key is set
if not API_KEY:
    allowed_origins = ["*"]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins if allowed_origins != ["*"] else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# API Key Dependency (optional if API_KEY is not set)
async def verify_api_key(request: Request, x_api_key: Optional[str] = Header(None, alias="X-API-Key")):
    # If API key is not configured, allow all requests (for development)
    if not API_KEY:
        return True
    
    # If API key is configured, verify it
    if not x_api_key:
        raise HTTPException(status_code=401, detail="API key missing. Please provide X-API-Key header.")
    if x_api_key != API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key.")
    return True


class InputData(BaseModel):
    """Input schema for /predict — these fields are required and case-sensitive.

    Pydantic Field examples are provided so FastAPI/OpenAPI UI shows sample payloads.
    """
    breed: str = Field(..., example="HolsteinFriesian")
    weight_kg: float = Field(..., gt=0, example=500.0)
    age_years: float = Field(..., ge=0, example=4.5)
    lactation_stage: str = Field(..., example="mid")

    drug_name: str = Field(..., example="Enrofloxacin")
    dose_mg_per_kg: float = Field(..., gt=0, example=5.0)
    number_of_doses: int = Field(..., ge=1, example=3)
    dose_interval_h: float = Field(..., gt=0, example=12.0)
    total_dose_mg: float = Field(..., ge=0, example=7500.0)

    animal_type: str = Field(..., example="Cow")
    infection_type: str = Field(..., example="Mastitis")


@app.post("/predict")
async def predict(payload: InputData, api_key: bool = Depends(verify_api_key)):
    """Make a prediction using the trained model."""
    try:
        pred = make_prediction(payload.dict())
        return {"prediction": float(pred)}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")


@app.get("/", tags=["health"])
def root():
    """Health / basic info endpoint.

    Use this to quickly check the service is up.
    """
    return {
        "status": "ok",
        "message": "Milk Model Predictor is running",
        "version": "1.0.0",
        "requires_api_key": bool(API_KEY)
    }


@app.get("/health", tags=["health"])
def health():
    """Detailed health check endpoint."""
    return {
        "status": "healthy",
        "service": "milk-model-predictor",
        "version": "1.0.0",
        "api_key_required": bool(API_KEY)
    }
