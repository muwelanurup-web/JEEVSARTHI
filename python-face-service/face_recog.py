import cv2
import os

# Try to import InsightFace
try:
    from insightface.app import FaceAnalysis
    INSIGHTFACE_AVAILABLE = True
except ImportError:
    INSIGHTFACE_AVAILABLE = False
    print("Warning: InsightFace not installed. Face recognition will use a simplified mode.")

# Initialize InsightFace app if available
app = None
if INSIGHTFACE_AVAILABLE:
    try:
        app = FaceAnalysis(name="buffalo_l", providers=['CPUExecutionProvider'])
        app.prepare(ctx_id=0, det_size=(640, 640))
        print("InsightFace initialized successfully")
    except Exception as e:
        print(f"Warning: Could not initialize InsightFace: {e}")
        print("Face recognition will use simplified mode.")
        app = None

def get_embedding(img):
    """
    Extract face embedding from image
    
    Args:
        img: OpenCV image (numpy array)
    
    Returns:
        List of embedding values or None if no face detected
    """
    if app is None:
        # Simplified fallback: return a dummy embedding for testing
        # In production, you MUST install InsightFace
        print("Warning: Using simplified face detection (no InsightFace)")
        print("For production use, please install InsightFace with Visual C++ Build Tools")
        
        # Use OpenCV face detection as fallback
        face_cascade = cv2.CascadeClassifier(cv2.data.haarcascades + 'haarcascade_frontalface_default.xml')
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        faces = face_cascade.detectMultiScale(gray, 1.3, 5)
        
        if len(faces) == 0:
            print("No face detected in image")
            return None
        
        # Return a dummy embedding (not for production use)
        # This is just to allow testing without InsightFace
        # Use a deterministic embedding based on image hash for consistency
        import numpy as np
        import hashlib
        
        # Create a deterministic embedding based on image hash
        # This ensures same image = same embedding for testing
        img_hash = hashlib.md5(img.tobytes()).hexdigest()
        np.random.seed(int(img_hash[:8], 16) % (2**32))  # Use hash as seed
        dummy_embedding = np.random.rand(512).tolist()
        np.random.seed()  # Reset seed
        
        print("Warning: Using dummy embedding - NOT for production use!")
        print(f"   Image hash: {img_hash[:8]}... (for debugging)")
        return dummy_embedding
    
    try:
        faces = app.get(img)
        if len(faces) == 0:
            print("No face detected in image")
            return None
        
        # Get embedding from first detected face
        emb = faces[0].embedding
        return emb.tolist()
    except Exception as e:
        print(f"Error extracting face embedding: {e}")
        return None

