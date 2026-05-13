const express = require('express');
const router = express.Router();
const faceController = require('../controllers/faceController');
const { protect } = require('../middleware/auth');

// Face registration route - requires authentication
router.post('/register', protect, faceController.register);

// Face login route - public (no auth required)
router.post('/login', faceController.login);

module.exports = router;

