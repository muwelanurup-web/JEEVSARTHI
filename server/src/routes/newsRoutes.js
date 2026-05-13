const express = require('express');
const router = express.Router();
const newsController = require('../controllers/newsController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { ADMIN_ROLES } = require('../constants/roles');

// Public routes - No authentication required
router.get('/', newsController.getAllNews);
router.get('/search', newsController.searchNews);
router.get('/announcements', newsController.getAnnouncements);
router.get('/:id', newsController.getNewsById);

module.exports = router;

