# JEEVSARTHI ML Model API - Withdrawal Prediction

Machine Learning API service for predicting milk withdrawal periods based on treatment data using CatBoost models.

## 📋 Overview

FastAPI-based service that provides predictions for milk withdrawal periods using a hierarchical CatBoost model architecture. The service takes animal treatment data and returns predicted withdrawal periods with confidence scores.

## 🛠️ Technology Stack

- **Framework**: FastAPI
- **ML Library**: CatBoost
- **Data Processing**: Pandas, NumPy
- **API**: Pydantic for validation
- **Server**: Uvicorn

## 📁 Directory Structure

```
model/
├── main.py              # FastAPI application
├── models/              # Trained model files
│   ├── level1_catboost.cbm    # Level 1 classifier
│   ├── level2_cat0.cbm        # Level 2 classifier (category 0)
│   ├── level2_cat1.cbm        # Level 2 classifier (category 1)
│   └── level2_cat2.cbm        # Level 2 classifier (category 2)
├── requirements.txt     # Python dependencies
└── render.yaml         # Deployment configuration
```

## 🚀 Getting Started

### Installation

```bash
pip install -r requirements.txt
```

### Environment Variables

Create a `.env` file or set environment variables:

```env
ML_MODEL_API_KEY=your_secret_api_key_here
ALLOWED_ORIGINS=http://localhost:5000,https://your-domain.com
```

### Running the Service

**Development Mode:**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8001
```

**Production Mode:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8001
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
  "service": "ml-model"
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
  "animal_age": 24,
  "animal_weight": 350,
  "drug_name": "Penicillin",
  "dosage": 5.0,
  "route": "intramuscular",
  "duration": 3,
  "species": "cattle",
  "lactation_status": "lactating"
}
```

**Response:**
```json
{
  "predicted_withdrawal_period": 72,
  "confidence_score": 0.89,
  "category": 1,
  "prediction_details": {
    "level1_prediction": 1,
    "level2_prediction": 72
  }
}
```

## 🤖 Model Architecture

The service uses a two-level hierarchical model:

1. **Level 1 Model**: Classifies the treatment into one of three categories (0, 1, 2)
2. **Level 2 Models**: Three separate models, one for each category, that predict the specific withdrawal period

### Input Features
- Animal age (months)
- Animal weight (kg)
- Drug name
- Dosage (mg/kg)
- Administration route
- Treatment duration (days)
- Animal species
- Lactation status

### Output
- Predicted withdrawal period (hours)
- Confidence score (0-1)
- Category classification
- Prediction details

## 🔒 Security

- API key authentication via `X-API-Key` header
- CORS configuration for allowed origins
- Input validation using Pydantic models
- Error handling and logging

## 📊 Model Performance

The models are trained on historical treatment data and validated for accuracy. Performance metrics are available upon request.

## 🔧 Configuration

### CORS Settings
Configure allowed origins via `ALLOWED_ORIGINS` environment variable (comma-separated).

### API Key
Generate a secure API key and set it in `ML_MODEL_API_KEY` environment variable.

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
    "animal_age": 24,
    "animal_weight": 350,
    "drug_name": "Penicillin",
    "dosage": 5.0,
    "route": "intramuscular",
    "duration": 3,
    "species": "cattle",
    "lactation_status": "lactating"
}

response = requests.post(
    "http://localhost:8001/predict",
    headers=headers,
    json=data
)

print(response.json())
```

### cURL
```bash
curl -X POST http://localhost:8001/predict \
  -H "X-API-Key: your_api_key" \
  -H "Content-Type: application/json" \
  -d '{
    "animal_age": 24,
    "animal_weight": 350,
    "drug_name": "Penicillin",
    "dosage": 5.0,
    "route": "intramuscular",
    "duration": 3,
    "species": "cattle",
    "lactation_status": "lactating"
  }'
```

## 🔍 Logging

The service includes comprehensive logging for:
- API requests and responses
- Model predictions
- Errors and exceptions
- Performance metrics

## 🧪 Testing

Test the API using the provided test scripts or integrate with the main application's test suite.

## 📚 Model Updates

To update the models:
1. Retrain models with new data
2. Replace model files in `models/` directory
3. Restart the service

---

**Note**: Ensure model files are present in the `models/` directory before starting the service. The service will fail to start if models are missing.

