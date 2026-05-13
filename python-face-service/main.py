from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import numpy as np
import cv2
from liveness import AntiSpoofing
from face_recog import get_embedding
import os

app = FastAPI(title="Face Recognition Service", version="1.0.0")

# CORS middleware to allow requests from Node.js server
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # In production, specify exact origins
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize liveness model
liveness_model_path = "models/anti_spoof.onnx"
if not os.path.exists(liveness_model_path):
    print(f"Warning: Liveness model not found at {liveness_model_path}")
    print("Liveness detection will use default values.")
liveness_model = AntiSpoofing(liveness_model_path)

@app.get("/")
async def root():
    return {
        "service": "Face Recognition Service",
        "version": "1.0.0",
        "endpoints": {
            "analyze": "POST /analyze - Analyze face for liveness and embedding"
        }
    }

@app.get("/health")
async def health():
    return {"status": "healthy", "service": "face-recognition"}

@app.post("/analyze")
async def analyze(file: UploadFile = File(...)):
    """
    Analyze face image for liveness detection and extract embedding
    
    Expected: multipart/form-data with 'file' field containing image
    Returns: {
        "liveness": bool,
        "livenessScore": float,
        "embedding": [float, ...] or null
    }
    """
    try:
        # Read image bytes
        img_bytes = await file.read()
        
        # Convert to numpy array
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        
        if img is None:
            raise HTTPException(status_code=400, detail="Invalid image format")
        
        # Liveness detection
        live_score = liveness_model.predict(img)
        is_real = live_score > 0.80
        
        # Face embedding
        embedding = get_embedding(img)
        
        response = {
            "liveness": is_real,
            "livenessScore": round(float(live_score), 4),
        }
        
        if embedding:
            response["embedding"] = embedding
        else:
            response["embedding"] = None
            response["error"] = "No face detected in image"
        
        return response
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"Error in /analyze endpoint: {e}")
        raise HTTPException(status_code=500, detail=f"Error processing image: {str(e)}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)

