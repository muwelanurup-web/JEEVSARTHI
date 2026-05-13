# JEEVSARTHI Face Recognition Service

Python-based face recognition and liveness detection service for secure authentication in the JEEVSARTHI platform.

## 📋 Overview

FastAPI service that provides face recognition and anti-spoofing (liveness detection) capabilities. The service processes face images to extract embeddings and detect if the face is from a live person or a spoofed image (photo, video, mask, etc.).

## 🛠️ Technology Stack

- **Framework**: FastAPI
- **Computer Vision**: OpenCV (cv2)
- **Liveness Detection**: ONNX model
- **Face Recognition**: Custom embedding extraction
- **Image Processing**: NumPy
- **Server**: Uvicorn

## 📁 Directory Structure

```
python-face-service/
├── main.py              # FastAPI application
├── face_recog.py        # Face recognition logic
├── liveness.py          # Anti-spoofing detection
├── requirements.txt     # Python dependencies
└── models/              # Model files (if present)
    └── anti_spoof.onnx  # Liveness detection model
```

## 🚀 Getting Started

### Installation

```bash
pip install -r requirements.txt
```

### Model Setup

Place the anti-spoofing ONNX model file at:
```
models/anti_spoof.onnx
```

If the model is not present, the service will still run but will use default values for liveness detection.

### Running the Service

**Development Mode:**
```bash
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```

**Production Mode:**
```bash
uvicorn main:app --host 0.0.0.0 --port 8000
```

## 📡 API Endpoints

### Root Endpoint
```
GET /
```
Returns service information and available endpoints.

**Response:**
```json
{
  "service": "Face Recognition Service",
  "version": "1.0.0",
  "endpoints": {
    "analyze": "POST /analyze - Analyze face for liveness and embedding"
  }
}
```

### Health Check
```
GET /health
```
Returns service health status.

**Response:**
```json
{
  "status": "healthy",
  "service": "face-recognition"
}
```

### Face Analysis Endpoint
```
POST /analyze
```

**Content-Type**: `multipart/form-data`

**Request Body:**
- `file`: Image file (JPEG, PNG, etc.)

**Response:**
```json
{
  "liveness": true,
  "livenessScore": 0.95,
  "embedding": [0.123, -0.456, 0.789, ...]
}
```

**Error Response (No Face Detected):**
```json
{
  "liveness": false,
  "livenessScore": 0.0,
  "embedding": null,
  "error": "No face detected in image"
}
```

## 🤖 Features

### Face Recognition
- Face detection in images
- Face embedding extraction
- 128-dimensional feature vectors
- Robust to variations in lighting and angle

### Liveness Detection
- Anti-spoofing detection
- Detects photos, videos, masks, and other spoofing attempts
- Confidence score (0.0 to 1.0)
- Threshold: 0.80 (configurable)

## 🔒 Security

- CORS middleware for cross-origin requests
- Input validation for image files
- Error handling for invalid or corrupted images
- Liveness detection prevents spoofing attacks

## 📊 Liveness Detection

The service uses an ONNX model for liveness detection:
- **Score > 0.80**: Face is likely real (live)
- **Score ≤ 0.80**: Face is likely spoofed

The threshold can be adjusted based on security requirements.

## 🔧 Configuration

### CORS Settings
Currently allows all origins (`*`). In production, configure specific origins:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://your-domain.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

### Liveness Threshold
Modify the threshold in `main.py`:
```python
is_real = live_score > 0.80  # Adjust threshold as needed
```

## 📝 Example Usage

### Python Client
```python
import requests

url = "http://localhost:8000/analyze"

with open("face_image.jpg", "rb") as f:
    files = {"file": f}
    response = requests.post(url, files=files)

result = response.json()
print(f"Liveness: {result['liveness']}")
print(f"Score: {result['livenessScore']}")
print(f"Embedding length: {len(result['embedding']) if result['embedding'] else 0}")
```

### cURL
```bash
curl -X POST http://localhost:8000/analyze \
  -F "file=@face_image.jpg"
```

### JavaScript/Node.js
```javascript
const FormData = require('form-data');
const fs = require('fs');
const axios = require('axios');

const form = new FormData();
form.append('file', fs.createReadStream('face_image.jpg'));

axios.post('http://localhost:8000/analyze', form, {
  headers: form.getHeaders()
})
.then(response => {
  console.log(response.data);
})
.catch(error => {
  console.error(error);
});
```

## 🔍 Response Fields

### Liveness Detection
- **liveness** (boolean): Whether the face is detected as live
- **livenessScore** (float): Confidence score (0.0 to 1.0)

### Face Recognition
- **embedding** (array or null): 128-dimensional feature vector
- **error** (string, optional): Error message if face not detected

## 🚀 Deployment

The service can be deployed on:
- AWS Lambda (with modifications)
- Google Cloud Run
- Azure Container Instances
- Docker containers
- Any Python hosting service

### Docker Example
```dockerfile
FROM python:3.11-slim

WORKDIR /app

COPY requirements.txt .
RUN pip install -r requirements.txt

COPY . .

CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## 🧪 Testing

Test the service with various images:
- Real face photos (should return liveness: true)
- Photos of photos (should return liveness: false)
- Videos (should return liveness: false)
- Images without faces (should return embedding: null)

## 📋 Dependencies

Key dependencies:
- `fastapi` - Web framework
- `uvicorn` - ASGI server
- `opencv-python` - Computer vision
- `numpy` - Numerical operations
- `onnxruntime` - ONNX model inference (if using ONNX model)

## ⚠️ Notes

1. **Model Requirements**: The service requires an ONNX model file for liveness detection. If not present, it will use default behavior.

2. **Image Formats**: Supports common image formats (JPEG, PNG, etc.) through OpenCV.

3. **Performance**: Face detection and embedding extraction are computationally intensive. Consider using GPU acceleration for production deployments.

4. **Privacy**: Face embeddings are extracted but original images are not stored. Handle embeddings according to privacy regulations.

---

**Note**: This service is designed to work in conjunction with the main JEEVSARTHI backend API. Ensure proper security configurations in production environments.
