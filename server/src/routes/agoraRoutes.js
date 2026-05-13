const express = require('express');
const router = express.Router();
const agoraController = require('../controllers/agoraController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Generate token for consultation
router.get('/token/consultation/:id', agoraController.generateConsultationToken);

// Generate generic token
router.get('/token', agoraController.generateToken);

module.exports = router;

