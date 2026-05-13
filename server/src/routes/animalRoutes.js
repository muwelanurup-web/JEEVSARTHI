const express = require('express');
const router = express.Router();
const animalController = require('../controllers/animalController');
const prescriptionController = require('../controllers/prescriptionController');
const { scanRateLimiter } = require('../middleware/rateLimiter');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { FARMER } = require('../constants/roles');

// Public scan endpoints (rate limited)
router.get('/scan', scanRateLimiter, animalController.getByTag);
router.post('/scan/image', scanRateLimiter, animalController.scanFromImage);

// Protected endpoints
router.use(protect);

router.post('/scan/log', animalController.logScanEvent);
router.patch('/:id/deactivateTag', animalController.deactivateTag);

// Animal health card routes (Farmer only)
router.post('/:animalId/health-card', authorize(FARMER), prescriptionController.createOrGetHealthCard);

module.exports = router;

