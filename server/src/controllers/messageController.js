const messageService = require('../services/messageService');
const { SUCCESS, CREATED } = require('../constants/statusCodes');

/**
 * @route   POST /api/consultation/:id/message
 * @desc    Send a message in consultation chat
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { text, image, audio, audioDuration } = req.body;
    const senderId = req.user.id;
    const senderRole = req.user.role;

    // Text is required, but can be minimal for voice messages
    // Voice messages typically have "🎤 Voice message" as text
    if (!text || !text.trim()) {
      return res.status(400).json({
        success: false,
        message: 'Message text is required',
      });
    }

    // Validate audio duration if audio is provided
    if (audio && (audioDuration === null || audioDuration === undefined || audioDuration < 0)) {
      return res.status(400).json({
        success: false,
        message: 'Audio duration is required when sending audio message',
      });
    }

    const result = await messageService.sendMessage(
      id,
      senderId,
      senderRole,
      text.trim(),
      image || null,
      audio || null,
      audioDuration || null
    );

    if (result.success) {
      // Emit socket event to notify all users in the consultation chat room
      const io = req.app.get('io');
      if (io && result.data) {
        const messageData = {
          id: result.data._id,
          consultationId: id,
          senderId: result.data.senderId._id || result.data.senderId,
          senderName: result.data.senderId.name || req.user.name,
          senderRole: result.data.senderRole,
          text: result.data.text,
          image: result.data.image || null,
          audio: result.data.audio || null,
          audioDuration: result.data.audioDuration || null,
          timestamp: result.data.createdAt,
          createdAt: result.data.createdAt,
        };
        
        // Broadcast to all users in the consultation chat room
        io.to(`consultation-chat-${id}`).emit('chat-message', messageData);
      }
      
      res.status(CREATED).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/consultation/:id/messages
 * @desc    Get messages for a consultation
 */
exports.getMessages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;

    const result = await messageService.getMessages(id, userId, limit, skip);

    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};

