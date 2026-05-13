const { RtcTokenBuilder, RtcRole } = require('agora-token');
const { SUCCESS } = require('../constants/statusCodes');

// Agora Configuration
const AGORA_APP_ID = process.env.AGORA_APP_ID || '9b6d232697834ac894c600adae595030';
const AGORA_APP_CERTIFICATE = process.env.AGORA_APP_CERTIFICATE || '988e8c53718945b7a0375c81940a17a0';

/**
 * @route   GET /api/agora/token
 * @desc    Generate Agora RTC token for video calling
 */
exports.generateToken = async (req, res, next) => {
  try {
    const { channelName, uid } = req.query;
    const userId = req.user.id; // Get from authenticated user

    if (!channelName) {
      return res.status(400).json({
        success: false,
        message: 'Channel name is required',
      });
    }

    // Use authenticated user ID or provided UID
    const userUid = uid || userId.toString().substring(0, 10); // Agora UID should be integer or string up to 10 chars
    const numericUid = parseInt(userUid.replace(/\D/g, '').substring(0, 9)) || 0;

    // Token expires in 1 hour (3600 seconds)
    const expirationTimeInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    // Build token with user account
    const token = RtcTokenBuilder.buildTokenWithUid(
      AGORA_APP_ID,
      AGORA_APP_CERTIFICATE,
      channelName,
      numericUid,
      RtcRole.PUBLISHER, // Role: PUBLISHER can publish and subscribe
      privilegeExpiredTs
    );

    res.status(SUCCESS).json({
      success: true,
      data: {
        token,
        channelName,
        uid: numericUid,
        appId: AGORA_APP_ID,
        expirationTime: privilegeExpiredTs,
      },
    });
  } catch (error) {
    console.error('Error generating Agora token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate token',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/agora/token/consultation/:id
 * @desc    Generate Agora token for a specific consultation
 */
exports.generateConsultationToken = async (req, res, next) => {
  try {
    const { id } = req.params; // consultationId
    const userId = req.user.id;
    const userRole = req.user.role;

    // Create channel name from consultation ID
    const channelName = `consultation-${id}`;

    // Generate unique UID based on user ID and role
    // This ensures same user always gets same UID for same consultation
    const uidString = `${userId}-${userRole}`.replace(/\D/g, '').substring(0, 9);
    const numericUid = parseInt(uidString) || Math.floor(Math.random() * 1000000);

    // Token expires in 1 hour
    const expirationTimeInSeconds = 3600;
    const currentTimestamp = Math.floor(Date.now() / 1000);
    const privilegeExpiredTs = currentTimestamp + expirationTimeInSeconds;

    // Build token
    const token = RtcTokenBuilder.buildTokenWithUid(
      AGORA_APP_ID,
      AGORA_APP_CERTIFICATE,
      channelName,
      numericUid,
      RtcRole.PUBLISHER,
      privilegeExpiredTs
    );

    res.status(SUCCESS).json({
      success: true,
      data: {
        token,
        channelName,
        uid: numericUid,
        appId: AGORA_APP_ID,
        expirationTime: privilegeExpiredTs,
      },
    });
  } catch (error) {
    console.error('Error generating consultation Agora token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to generate token',
      error: error.message,
    });
  }
};

