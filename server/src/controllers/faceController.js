const User = require('../models/User');
const axios = require('axios');
const FormData = require('form-data');
const { generateToken } = require('../utils/token');
const fs = require('fs');
const path = require('path');

// Python Face Service URL (configurable via environment variable)
const PYTHON_FACE_SERVICE_URL = process.env.PYTHON_FACE_SERVICE_URL || 'http://localhost:8000';

/**
 * Helper function to calculate Euclidean distance between two embeddings
 */
function calculateDistance(embedding1, embedding2) {
  if (!embedding1 || !embedding2) {
    return Infinity;
  }
  
  if (embedding1.length !== embedding2.length) {
    return Infinity;
  }
  
  let sum = 0;
  for (let i = 0; i < embedding1.length; i++) {
    sum += Math.pow(embedding1[i] - embedding2[i], 2);
  }
  
  return Math.sqrt(sum);
}

/**
 * Register face for user
 * POST /api/face/register
 */
const register = async (req, res) => {
  try {
    const { image } = req.body; // Base64 encoded image
    const userId = req.user.id; // From auth middleware

    if (!image) {
      return res.status(400).json({
        success: false,
        message: 'Image is required',
      });
    }

    // Convert base64 to buffer
    let imageBuffer;
    try {
      // Remove data URL prefix if present (data:image/jpeg;base64,...)
      const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
      imageBuffer = Buffer.from(base64Data, 'base64');
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image format',
      });
    }

    // Send image to Python service
    const formData = new FormData();
    formData.append('file', imageBuffer, {
      filename: 'face.jpg',
      contentType: 'image/jpeg',
    });

    let pythonResponse;
    try {
      pythonResponse = await axios.post(
        `${PYTHON_FACE_SERVICE_URL}/analyze`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000, // 30 seconds timeout
        }
      );
    } catch (error) {
      console.error('Error calling Python face service:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Face recognition service unavailable. Please try again later.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }

    const { liveness, livenessScore, embedding } = pythonResponse.data;

    // Check liveness
    if (!liveness) {
      return res.status(400).json({
        success: false,
        message: 'Fake face detected. Please use a real face image.',
        livenessScore: livenessScore,
      });
    }

    // Check if face was detected
    if (!embedding) {
      return res.status(400).json({
        success: false,
        message: 'No face detected in image. Please ensure your face is clearly visible.',
      });
    }

    // Update user with face embedding
    await User.findByIdAndUpdate(userId, {
      faceEnabled: true,
      faceEmbedding: embedding,
    });

    res.json({
      success: true,
      message: 'Face registered successfully',
      livenessScore: livenessScore,
    });
  } catch (error) {
    console.error('Face registration error:', error);
    res.status(500).json({
      success: false,
      message: 'Error registering face',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

/**
 * Login using face recognition
 * POST /api/face/login
 */
const login = async (req, res) => {
  try {
    const { userId, phone, image } = req.body;

    if (!image) {
      return res.status(400).json({
        success: false,
        message: 'Image is required',
      });
    }

    // Normalize phone number function
    const normalizePhone = (phoneNum) => {
      if (!phoneNum) return null;
      // Remove all non-digits
      let normalized = phoneNum.replace(/\D/g, '');
      
      // Remove country code (+91, 91, etc.)
      if (normalized.startsWith('91') && normalized.length === 12) {
        normalized = normalized.substring(2);
      }
      
      // Remove leading 0 if present
      if (normalized.startsWith('0') && normalized.length === 11) {
        normalized = normalized.substring(1);
      }
      
      // Return last 10 digits if longer
      if (normalized.length > 10) {
        normalized = normalized.slice(-10);
      }
      
      return normalized.length === 10 ? normalized : null;
    };

    // Find user by userId or phone
    let user;
    if (userId) {
      user = await User.findById(userId);
    } else if (phone) {
      const normalizedPhone = normalizePhone(phone);
      
      if (!normalizedPhone) {
        return res.status(400).json({
          success: false,
          message: 'Invalid phone number format. Please enter a valid 10-digit mobile number.',
        });
      }

      // Try multiple phone number formats
      user = await User.findOne({
        $or: [
          { phone: normalizedPhone },
          { phone: `+91${normalizedPhone}` },
          { phone: `91${normalizedPhone}` },
          { phone: `0${normalizedPhone}` },
        ]
      });
      
      // If still not found, try FarmerProfile
      if (!user) {
        const FarmerProfile = require('../models/FarmerProfile');
        const farmerProfile = await FarmerProfile.findOne({
          $or: [
            { mobileNumber: normalizedPhone },
            { mobileNumber: `+91${normalizedPhone}` },
            { mobileNumber: `91${normalizedPhone}` },
            { mobileNumber: `0${normalizedPhone}` },
          ]
        }).populate('farmerId');
        
        if (farmerProfile && farmerProfile.farmerId) {
          user = await User.findById(farmerProfile.farmerId);
        }
      }
    } else {
      return res.status(400).json({
        success: false,
        message: 'UserId or phone number is required',
      });
    }

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this phone number. Please check your phone number or use a different login method.',
      });
    }

    if (!user.faceEnabled || !user.faceEmbedding || user.faceEmbedding.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Face login not enabled for this user. Please enable it first from Profile settings.',
        code: 'FACE_NOT_ENABLED',
      });
    }

    // Convert base64 to buffer
    let imageBuffer;
    try {
      const base64Data = image.replace(/^data:image\/\w+;base64,/, '');
      imageBuffer = Buffer.from(base64Data, 'base64');
    } catch (error) {
      return res.status(400).json({
        success: false,
        message: 'Invalid image format',
      });
    }

    // Send image to Python service
    const formData = new FormData();
    formData.append('file', imageBuffer, {
      filename: 'face.jpg',
      contentType: 'image/jpeg',
    });

    let pythonResponse;
    try {
      pythonResponse = await axios.post(
        `${PYTHON_FACE_SERVICE_URL}/analyze`,
        formData,
        {
          headers: formData.getHeaders(),
          timeout: 30000,
        }
      );
    } catch (error) {
      console.error('Error calling Python face service:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Face recognition service unavailable. Please try again later.',
        error: process.env.NODE_ENV === 'development' ? error.message : undefined,
      });
    }

    const { liveness, embedding } = pythonResponse.data;

    // Check liveness
    if (!liveness) {
      return res.status(400).json({
        success: false,
        message: 'Fake face detected',
      });
    }

    // Check if face was detected
    if (!embedding) {
      return res.status(400).json({
        success: false,
        message: 'Face not detected. Please try again.',
      });
    }

    // Compare embeddings
    const distance = calculateDistance(user.faceEmbedding, embedding);
    // For development mode with dummy embeddings, use a more lenient threshold
    // In production with proper InsightFace, use 0.80
    const threshold = process.env.NODE_ENV === 'production' ? 0.80 : 10.0; // Temporary: allow dummy embeddings in dev

    // Check if distance is suspiciously high (might indicate dummy embeddings)
    if (distance > 5.0) {
      console.warn(`⚠️ Very high face distance (${distance}). This might indicate dummy embeddings or InsightFace not properly installed.`);
    }

    if (distance < threshold && liveness === true) {
      // Generate JWT token
      const token = generateToken(user._id);

      res.json({
        success: true,
        message: 'Login successful',
        token: token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
        },
        distance: distance,
      });
    } else {
      // Provide more helpful error message based on distance
      let errorMessage = 'Face mismatch. Please try again.';
      if (distance > 5.0) {
        errorMessage = 'Face recognition not working properly. This might be a development environment issue. Please ensure InsightFace is properly installed.';
      } else if (distance > threshold) {
        errorMessage = `Face mismatch (similarity: ${(100 - distance * 10).toFixed(0)}%). Please ensure good lighting and try again.`;
      }
      
      res.status(401).json({
        success: false,
        message: errorMessage,
        distance: distance,
      });
    }
  } catch (error) {
    console.error('Face login error:', error);
    res.status(500).json({
      success: false,
      message: 'Error during face login',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined,
    });
  }
};

module.exports = {
  register,
  login,
};

