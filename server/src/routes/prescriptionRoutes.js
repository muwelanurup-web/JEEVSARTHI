const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { VET, FARMER, CHEMIST } = require('../constants/roles');

// Vet routes
router.post('/create', protect, authorize(VET), prescriptionController.createPrescription);
router.get('/vet/all', protect, authorize(VET), prescriptionController.getVetAllPrescriptions);

// Get all prescriptions for farmer's animals - Must be before /animal/:animalId route
router.get('/farmer/all', protect, authorize(FARMER), prescriptionController.getFarmerAllPrescriptions);

// Get animal prescriptions (Farmer, Vet) - Must be before /:id route
router.get('/animal/:animalId', protect, authorize(FARMER, VET), prescriptionController.getAnimalPrescriptions);

// Task routes - Must be before /:id route
router.get('/tasks/animal/:animalId', protect, authorize(FARMER), prescriptionController.getAnimalTasks);
router.put('/tasks/:taskId/complete', protect, authorize(FARMER), prescriptionController.markTaskComplete);
router.put('/tasks/:taskId/uncomplete', protect, authorize(FARMER), prescriptionController.markTaskIncomplete);

// Farmer routes - Must be before /:id route
router.put('/:id/farmer-done', protect, authorize(FARMER), prescriptionController.markFarmerDone);

// Get prescription by ID - Must be last to avoid route conflicts
router.get('/:id', protect, prescriptionController.getPrescriptionById);

module.exports = router;

