const axios = require('axios');
const { SUCCESS } = require('../constants/statusCodes');

// VideoSDK Configuration
const VIDEOSDK_API_KEY = process.env.VIDEOSDK_API_KEY || '41741025-190d-4a8d-9951-584fe0341ddf';
const VIDEOSDK_SECRET_KEY = process.env.VIDEOSDK_SECRET_KEY || 'cd75680a9b31295898b317bca484d8f3ce8eb1f8c7874800aa138d2a0de96280';
const VIDEOSDK_API_URL = 'https://api.videosdk.live/v2';

/**
 * @route   POST /api/videosdk/create-room
 * @desc    Create a VideoSDK meeting room
 */
exports.createRoom = async (req, res, next) => {
  try {
    // Create room using VideoSDK API
    const response = await axios.post(
      `${VIDEOSDK_API_URL}/rooms`,
      {},
      {
        headers: {
          Authorization: VIDEOSDK_SECRET_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    const roomData = response.data;

    res.status(SUCCESS).json({
      success: true,
      data: {
        roomId: roomData.roomId,
        meetingId: roomData.roomId, // Alias for compatibility
        createdAt: roomData.createdAt,
      },
      message: 'Room created successfully',
    });
  } catch (error) {
    console.error('Error creating VideoSDK room:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create video room',
      error: error.response?.data?.message || error.message,
    });
  }
};

/**
 * @route   POST /api/videosdk/create-room/consultation/:id
 * @desc    Create a VideoSDK room for a specific consultation
 */
exports.createConsultationRoom = async (req, res, next) => {
  try {
    const { id } = req.params; // consultationId
    const userId = req.user.id;
    const userRole = req.user.role;

    // Create room using VideoSDK API
    const response = await axios.post(
      `${VIDEOSDK_API_URL}/rooms`,
      {},
      {
        headers: {
          Authorization: VIDEOSDK_SECRET_KEY,
          'Content-Type': 'application/json',
        },
      }
    );

    const roomData = response.data;

    // Optionally, you can store the roomId in the consultation document
    // This would require updating the Consultation model
    // For now, we'll just return the roomId

    res.status(SUCCESS).json({
      success: true,
      data: {
        roomId: roomData.roomId,
        meetingId: roomData.roomId, // Alias for compatibility
        consultationId: id,
        createdAt: roomData.createdAt,
      },
      message: 'Consultation room created successfully',
    });
  } catch (error) {
    console.error('Error creating consultation VideoSDK room:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to create consultation video room',
      error: error.response?.data?.message || error.message,
    });
  }
};

/**
 * @route   GET /api/videosdk/validate-room/:roomId
 * @desc    Validate if a room exists
 */
exports.validateRoom = async (req, res, next) => {
  try {
    const { roomId } = req.params;

    const response = await axios.get(
      `${VIDEOSDK_API_URL}/rooms/validate/${roomId}`,
      {
        headers: {
          Authorization: VIDEOSDK_SECRET_KEY,
        },
      }
    );

    res.status(SUCCESS).json({
      success: true,
      data: {
        roomId,
        valid: response.data.roomId === roomId,
      },
    });
  } catch (error) {
    console.error('Error validating VideoSDK room:', error.response?.data || error.message);
    res.status(500).json({
      success: false,
      message: 'Failed to validate room',
      error: error.response?.data?.message || error.message,
    });
  }
};

