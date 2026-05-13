const express = require('express');
const router = express.Router();
const videosdkController = require('../controllers/videosdkController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Create room for consultation
router.post('/create-room/consultation/:id', videosdkController.createConsultationRoom);

// Create generic room
router.post('/create-room', videosdkController.createRoom);

// Validate room
router.get('/validate-room/:roomId', videosdkController.validateRoom);

module.exports = router;

