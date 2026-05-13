const express = require('express');
const router = express.Router();
const aiController = require('../controllers/aiController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { FARMER, VET, REGULATOR, SUPER_ADMIN, STATE_ADMIN, DISTRICT_ADMIN, ADMIN_ROLES } = require('../constants/roles');

// All AI routes require authentication
router.use(protect);

/**
 * FARMER AI ROUTES
 */

// 1. AI Symptom Checker (with optional image)
router.post(
  '/symptom-checker',
  authorize(FARMER),
  aiController.upload.single('image'),
  aiController.analyzeSymptoms
);

// 2. Smart Medicine Guidance
router.post(
  '/medicine-check',
  authorize(FARMER),
  aiController.checkMedicine
);

// 3. AI QR Scan Helper - Analyze Animal History
router.post(
  '/analyze-history',
  authorize(FARMER, VET),
  aiController.analyzeHistory
);

// 4. Image-Based Diagnosis
router.post(
  '/image-diagnosis',
  authorize(FARMER, VET),
  aiController.upload.single('image'),
  aiController.analyzeImage
);

/**
 * VETERINARIAN AI ROUTES
 */

// 5. AI Prescription Helper
router.post(
  '/prescription-helper',
  authorize(VET),
  aiController.suggestPrescription
);

// 6. AI Treatment Summary Generator
router.post(
  '/treatment-summary',
  authorize(VET),
  aiController.generateSummary
);

// 7. AI Lab & MRL Helper
router.post(
  '/mrl-info',
  authorize(VET),
  aiController.getMRLInfo
);

// 8. AI Consultation Summary
router.post(
  '/consultation-summary',
  authorize(VET),
  aiController.generateConsultationSummary
);

/**
 * ADMIN/REGULATOR AI ROUTES
 */

// 9. AI AMU Pattern Detection
router.post(
  '/amu-patterns',
  authorize(SUPER_ADMIN, STATE_ADMIN, DISTRICT_ADMIN, REGULATOR),
  aiController.detectAMUPatterns
);

/**
 * SYSTEM-WIDE AI ROUTES
 */

// 10. AI Dashboard Insights
router.post(
  '/dashboard-insights',
  authorize(FARMER, VET, SUPER_ADMIN, STATE_ADMIN, DISTRICT_ADMIN, REGULATOR),
  aiController.generateDashboardInsights
);

// 11. AI Auto-Fill Form Helper
router.post(
  '/auto-fill',
  authorize(FARMER, VET),
  aiController.upload.single('image'),
  aiController.autoFillForm
);

// 12. Voice-to-Text Transcription
router.post(
  '/transcribe-voice',
  authorize(FARMER, VET),
  aiController.transcribeVoice
);

module.exports = router;

