const chatService = require('../services/chatService');
const { SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/chat/gemini
 * @desc    Send message to Gemini AI chatbot
 * @access  Private
 */
exports.sendMessage = async (req, res, next) => {
  try {
    const { message, language = 'en', role = 'farmer' } = req.body;
    const userId = req.user.id;

    // Validate input
    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Message is required',
      });
    }

    // Validate language
    const validLanguages = ['en', 'hi', 'mr', 'gu'];
    const selectedLanguage = validLanguages.includes(language) ? language : 'en';

    // Validate role
    const validRoles = ['farmer', 'vet'];
    const selectedRole = validRoles.includes(role) ? role : 'farmer';

    // Generate response
    const result = await chatService.generateChatResponse(
      message.trim(),
      selectedLanguage,
      selectedRole,
      userId
    );

    res.status(SUCCESS).json({
      success: result.success,
      reply: result.reply,
      suggestions: result.suggestions || [],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/chat/clear
 * @desc    Clear chat session for user
 * @access  Private
 */
exports.clearChat = async (req, res, next) => {
  try {
    const userId = req.user.id;
    chatService.clearChatSession(userId);

    res.status(SUCCESS).json({
      success: true,
      message: 'Chat session cleared',
    });
  } catch (error) {
    next(error);
  }
};

