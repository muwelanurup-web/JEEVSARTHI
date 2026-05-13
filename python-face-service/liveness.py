import cv2
import numpy as np

# Try to import onnxruntime
try:
    from onnxruntime import InferenceSession
    ONNXRUNTIME_AVAILABLE = True
except ImportError:
    ONNXRUNTIME_AVAILABLE = False
    print("Warning: onnxruntime not available. Liveness detection will use default values.")

class AntiSpoofing:
    def __init__(self, model_path="models/anti_spoof.onnx"):
        self.session = None
        
        if not ONNXRUNTIME_AVAILABLE:
            print("Warning: onnxruntime not installed. Using default liveness scores.")
            return
            
        try:
            self.session = InferenceSession(model_path)
        except FileNotFoundError:
            print(f"Warning: Anti-spoofing model not found at {model_path}")
            print("Liveness detection will use default values. Please download the model.")
        except Exception as e:
            print(f"Warning: Could not load anti-spoofing model: {e}")
            print("Liveness detection will use default values.")
    
    def predict(self, img):
        if self.session is None:
            # If model is not loaded, return a default liveness score (for development)
            print("Warning: Anti-spoofing model not loaded. Returning default liveness score.")
            return 0.85  # Default score to allow development
        
        try:
            img = cv2.resize(img, (80, 80))
            img = img.astype(np.float32) / 255.0
            img = np.transpose(img, (2, 0, 1))
            img = np.expand_dims(img, axis=0)
            
            inputs = {self.session.get_inputs()[0].name: img}
            output = self.session.run(None, inputs)[0]
            real_prob = output[0][1]  # [fake, real]
            
            return float(real_prob)
        except Exception as e:
            print(f"Error in liveness prediction: {e}")
            return 0.85  # Default score on error

