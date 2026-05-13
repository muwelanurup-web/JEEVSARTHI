const express = require('express');
const router = express.Router();
const mrlController = require('../controllers/mrlController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// MRL routes
router.get('/dashboard', mrlController.getMRLDashboard);
router.get('/data', mrlController.getMRLData);
router.post('/data', mrlController.createMRLData);
router.get('/check', mrlController.checkMRL);

module.exports = router;

