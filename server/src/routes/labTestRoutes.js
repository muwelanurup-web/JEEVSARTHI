const express = require('express');
const router = express.Router();
const labTestController = require('../controllers/labTestController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Lab test routes
router.post('/', labTestController.createLabTest);
router.get('/', labTestController.getLabTests);
router.get('/:id', labTestController.getLabTestById);
router.put('/:id/result', labTestController.updateLabTestResult);
router.patch('/:id/cancel', labTestController.cancelLabTest);

module.exports = router;

