const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const labController = require('../controllers/labController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { LAB } = require('../constants/roles');

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = 'uploads/lab-reports';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|pdf/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Only PDF and image files are allowed'));
    }
  },
});

router.use(protect);
router.use(authorize(LAB));

router.post('/tests', labController.uploadTestResult);
router.get('/tests', labController.getLabTests);
router.get('/tests/:id', labController.getTestDetails);
router.patch('/tests/:id/status', labController.updateTestStatus);
router.post('/reports', upload.fields([
  { name: 'reportFile', maxCount: 1 },
  { name: 'microscopeImage', maxCount: 1 }
]), labController.uploadLabReport);
router.get('/dashboard', labController.getDashboard);

module.exports = router;

