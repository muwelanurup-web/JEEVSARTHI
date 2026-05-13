const express = require('express');
const router = express.Router();
const vetController = require('../controllers/vetController');
const { protect } = require('../middleware/auth');

// All routes require authentication
router.use(protect);

// Vet profile routes
router.post(
  '/profile',
  vetController.uploadFiles,
  vetController.createOrUpdateProfile
);
router.get('/profile', vetController.getProfile);

// Nearby vets search (public but requires auth)
router.get('/nearby', vetController.searchNearbyVets);

// Get animals from consultations
router.get('/animals', vetController.getAnimals);

// Get vet dashboard
router.get('/dashboard', vetController.getDashboard);

// Get joined farmers
router.get('/joined-farmers', vetController.getJoinedFarmers);

// Toggle availability status
router.patch('/availability', vetController.toggleAvailability);

// Order lab test
router.post('/order-lab-test', vetController.orderLabTest);

// Public vet profile (for farmers to view vet details)
router.get('/:vetId/public', vetController.getPublicProfile);

module.exports = router;

