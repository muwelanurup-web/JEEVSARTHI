const express = require('express');
const router = express.Router();
const retailerController = require('../controllers/retailerController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { RETAILER } = require('../constants/roles');

// All routes require authentication and retailer role
router.use(protect);
router.use(authorize(RETAILER));

// Search farmer
router.get('/search-farmer/:searchTerm', retailerController.searchFarmer);

// Create feed sale
router.post('/feed-sales', retailerController.createFeedSale);

// Get dashboard
router.get('/dashboard', retailerController.getRetailerDashboard);

// Get feed sales history
router.get('/feed-sales', retailerController.getFeedSalesHistory);

// Get analytics data
router.get('/analytics', retailerController.getRetailerAnalytics);

module.exports = router;

