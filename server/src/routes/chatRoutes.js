const express = require('express');
const router = express.Router();
const chatController = require('../controllers/chatController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Chat routes
router.post('/gemini', chatController.sendMessage);
router.delete('/clear', chatController.clearChat);

module.exports = router;

