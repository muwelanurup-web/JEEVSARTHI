# JEEVSARTHI Milk Model API - Milk Quality Prediction

Machine Learning API service for predicting milk quality parameters and potential issues based on milk composition data.

## 📋 Overview

FastAPI-based service that provides predictions for milk quality using trained machine learning models. The service analyzes milk composition data and returns quality predictions and recommendations.

## 🛠️ Technology Stack

- **Framework**: FastAPI
- **ML Libraries**: XGBoost, Scikit-learn, Joblib
- **Data Processing**: Pandas, NumPy
- **API**: Pydantic for validation
- **Server**: Uvicorn

## 📁 Directory Structure

```
milk_model/
├── main.py              # FastAPI application
├── predict.py           # Prediction logic
├── predict_utils.py     # Utility functions
├── model.pkl            # Trained model file
├── encoders.pkl         # Label encoders
├── requirements.txt     # Python dependencies
├── render.yaml         # Deployment configuration
├── scripts/            # Utility scripts
│   └── inspect_encoders.py
└── tests/              # Test files
    ├── test_api_endpoints.py
    └── test_prediction_smoke.py
```

## 🚀 Getting Started

### Installation

```bash
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file or set environment variables:

```env
MILK_MODEL_API_KEY=your_secret_api_key_here
ALLOWED_ORIGINS=http://localhost:5000,https://your-domain.com
```

### Running the Service

**Development Mode:**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8002
```

**Production Mode:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8002
```

## 📡 API Endpoints

### Health Check
```
GET /health
```
Returns service health status.

**Response:**
```json
{
  "status": "healthy",
  "service": "milk-model"
}
```

### Prediction Endpoint
```
POST /predict
```

**Headers:**
```
X-API-Key: your_api_key
Content-Type: application/json
```

**Request Body:**
```json
{
  "fat_content": 4.5,
  "protein_content": 3.2,
  "lactose_content": 4.8,
  "solid_content": 12.5,
  "ph_level": 6.7,
  "temperature": 4.0,
  "bacterial_count": 50000,
  "somatic_cell_count": 200000
}
```

**Response:**
```json
{
  "prediction": "good_quality",
  "confidence": 0.92,
  "quality_score": 8.5,
  "recommendations": [
    "Milk quality is within acceptable limits",
    "Continue current storage conditions"
  ],
  "prediction_details": {
    "probability_good": 0.92,
    "probability_fair": 0.07,
    "probability_poor": 0.01
  }
}
```

## 🤖 Model Architecture

The service uses an XGBoost classifier trained on milk composition data to predict quality categories:

- **Good Quality**: Milk meets all quality standards
- **Fair Quality**: Milk has minor quality issues
- **Poor Quality**: Milk has significant quality issues

### Input Features
- Fat content (%)
- Protein content (%)
- Lactose content (%)
- Solid content (%)
- pH level
- Temperature (°C)
- Bacterial count (CFU/ml)
- Somatic cell count (cells/ml)

### Output
- Quality prediction (category)
- Confidence score
- Quality score (0-10)
- Recommendations
- Probability distribution

## 🔒 Security

- API key authentication via `X-API-Key` header
- CORS configuration for allowed origins
- Input validation using Pydantic models
- Error handling and logging

## 📊 Model Performance

The model is trained on validated milk quality data and provides high accuracy predictions. Performance metrics are logged and can be monitored.

## 🔧 Configuration

### CORS Settings
Configure allowed origins via `ALLOWED_ORIGINS` environment variable (comma-separated).

### API Key
Generate a secure API key and set it in `MILK_MODEL_API_KEY` environment variable.

## 🧪 Testing

### Run Tests
```bash
# Install test dependencies
pip install pytest httpx

# Run all tests
pytest tests/

# Run specific test
pytest tests/test_api_endpoints.py
```

### Test Files
- `test_api_endpoints.py` - API endpoint tests
- `test_prediction_smoke.py` - Smoke tests for predictions

## 🚀 Deployment

### Render Deployment
The service is configured for deployment on Render using `render.yaml`.

### Other Platforms
The service can be deployed on:
- AWS Lambda (with modifications)
- Google Cloud Run
- Azure Container Instances
- Docker containers
- Any Python hosting service

## 📝 Example Usage

### Python Client
```python
import requests

headers = {
    "X-API-Key": "your_api_key",
    "Content-Type": "application/json"
}

data = {
    "fat_content": 4.5,
    "protein_content": 3.2,
    "lactose_content": 4.8,
    "solid_content": 12.5,
    "ph_level": 6.7,
    "temperature": 4.0,
    "bacterial_count": 50000,
    "somatic_cell_count": 200000
}

response = requests.post(
    "http://localhost:8002/predict",
    headers=headers,
    json=data
)

print(response.json())
```

### cURL
```bash
curl -X POST http://localhost:8002/predict \
  -H "X-API-Key: your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "fat_content": 4.5,
    "protein_content": 3.2,
    "lactose_content": 4.8,
    "solid_content": 12.5,
    "ph_level": 6.7,
    "temperature": 4.0,
    "bacterial_count": 50000,
    "somatic_cell_count": 200000
  }'
```

## 🔍 Logging

The service includes comprehensive logging for:
- API requests and responses
- Model predictions
- Errors and exceptions
- Performance metrics

## 📚 Model Updates

To update the model:
1. Retrain model with new data
2. Update `model.pkl` and `encoders.pkl` files
3. Restart the service

## 🛠️ Utility Scripts

### Inspect Encoders
```bash
python scripts/inspect_encoders.py
```
This script helps inspect the label encoders used in the model.

## 📋 Dependencies

Key dependencies:
- `fastapi` - Web framework
- `uvicorn` - ASGI server
- `pandas` - Data processing
- `numpy` - Numerical operations
- `joblib` - Model serialization
- `scikit-learn` - Machine learning utilities
- `xgboost` - Gradient boosting model
- `pydantic` - Data validation
- `httpx` - HTTP client (for testing)

---

**Note**: Ensure model files (`model.pkl` and `encoders.pkl`) are present in the directory before starting the service. The service will fail to start if models are missing.
