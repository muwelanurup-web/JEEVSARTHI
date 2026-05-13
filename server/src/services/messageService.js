const Message = require('../models/Message');
const Consultation = require('../models/Consultation');

/**
 * Send a message in a consultation chat
 * @param {String} consultationId - Consultation ID
 * @param {String} senderId - Sender's user ID
 * @param {String} senderRole - Sender's role ('farmer' or 'vet')
 * @param {String} text - Message text
 * @param {String} image - Optional image URL
 * @param {String} audio - Optional audio base64 data
 * @param {Number} audioDuration - Optional audio duration in seconds
 * @returns {Object} - Created message
 */
const sendMessage = async (consultationId, senderId, senderRole, text, image = null, audio = null, audioDuration = null) => {
  try {
    // Verify consultation exists and user is part of it
    const consultation = await Consultation.findById(consultationId);
    if (!consultation) {
      return {
        success: false,
        message: 'Consultation not found',
      };
    }

    // Verify sender is either farmer or vet of this consultation
    const isFarmer = consultation.farmerId.toString() === senderId.toString();
    const isVet = consultation.vetId && consultation.vetId.toString() === senderId.toString();

    if (!isFarmer && !isVet) {
      return {
        success: false,
        message: 'You are not authorized to send messages in this consultation',
      };
    }

    // Verify role matches
    if ((senderRole === 'farmer' && !isFarmer) || (senderRole === 'vet' && !isVet)) {
      return {
        success: false,
        message: 'Sender role does not match consultation participants',
      };
    }

    // Create message
    const message = await Message.create({
      consultationId,
      senderId,
      senderRole,
      text,
      image,
      audio,
      audioDuration,
    });

    // Populate sender info
    await message.populate('senderId', 'name email avatar');

    return {
      success: true,
      data: message,
    };
  } catch (error) {
    console.error('Error sending message:', error);
    return {
      success: false,
      message: 'Error sending message',
      error: error.message,
    };
  }
};

/**
 * Get messages for a consultation
 * @param {String} consultationId - Consultation ID
 * @param {String} userId - User ID requesting messages
 * @param {Number} limit - Number of messages to return (default: 50)
 * @param {Number} skip - Number of messages to skip (for pagination)
 * @returns {Array} - List of messages
 */
const getMessages = async (consultationId, userId, limit = 50, skip = 0) => {
  try {
    // Verify consultation exists and user is part of it
    const consultation = await Consultation.findById(consultationId);
    if (!consultation) {
      return {
        success: false,
        message: 'Consultation not found',
      };
    }

    // Verify user is either farmer or vet of this consultation
    const isFarmer = consultation.farmerId.toString() === userId.toString();
    const isVet = consultation.vetId && consultation.vetId.toString() === userId.toString();

    if (!isFarmer && !isVet) {
      return {
        success: false,
        message: 'You are not authorized to view messages in this consultation',
      };
    }

    // Get messages
    const messages = await Message.find({ consultationId })
      .populate('senderId', 'name email avatar')
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .lean();

    // Reverse to get chronological order (oldest first)
    messages.reverse();

    // Mark messages as read for the requesting user
    const unreadMessageIds = messages
      .filter((msg) => msg.senderId._id.toString() !== userId.toString() && !msg.read)
      .map((msg) => msg._id);

    if (unreadMessageIds.length > 0) {
      await Message.updateMany(
        { _id: { $in: unreadMessageIds } },
        { read: true, readAt: new Date() }
      );
    }

    return {
      success: true,
      data: messages,
      count: messages.length,
    };
  } catch (error) {
    console.error('Error getting messages:', error);
    return {
      success: false,
      message: 'Error fetching messages',
      error: error.message,
    };
  }
};

module.exports = {
  sendMessage,
  getMessages,
};

