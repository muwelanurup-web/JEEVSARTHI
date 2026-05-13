const express = require('express');
const router = express.Router();
const consultationController = require('../controllers/consultationController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Public route - find nearby vets (but still requires auth)
router.get('/vets/nearby', consultationController.findNearbyVets);

// Farmer routes
router.post('/create', consultationController.uploadConsultationImages, consultationController.createConsultation);
router.get('/farmer/list', consultationController.getFarmerConsultations);

// Vet routes
router.patch('/accept/:id', consultationController.acceptConsultation);
router.get('/vet/list', consultationController.getVetConsultations);
router.get('/vet/pending', consultationController.getPendingConsultationsNearVet);

// Common routes
router.get('/:id', consultationController.getConsultation);
router.patch('/:id/status', consultationController.updateConsultationStatus);

// Message routes
const messageController = require('../controllers/messageController');
router.post('/:id/message', messageController.sendMessage);
router.get('/:id/messages', messageController.getMessages);

module.exports = router;

