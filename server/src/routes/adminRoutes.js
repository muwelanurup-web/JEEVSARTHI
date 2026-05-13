const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const mlVerificationController = require('../controllers/mlVerificationController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');

// Super Admin Routes
router.get(
  '/super-admin/dashboard',
  protect,
  authorize('super_admin'),
  adminController.getSuperAdminDashboard
);

router.post(
  '/super-admin/create-state-admin',
  protect,
  authorize('super_admin'),
  adminController.createStateAdmin
);

router.get(
  '/super-admin/state-admins',
  protect,
  authorize('super_admin'),
  adminController.getStateAdmins
);

router.put(
  '/super-admin/state-admins/:id',
  protect,
  authorize('super_admin'),
  adminController.updateStateAdmin
);

router.delete(
  '/super-admin/state-admins/:id',
  protect,
  authorize('super_admin'),
  adminController.deleteStateAdmin
);

router.get(
  '/super-admin/national-analytics',
  protect,
  authorize('super_admin'),
  adminController.getNationalAnalytics
);

router.get(
  '/super-admin/live-amu-monitoring',
  protect,
  authorize('super_admin'),
  adminController.getLiveAMUMonitoring
);

router.get(
  '/super-admin/mrl-compliance',
  protect,
  authorize('super_admin'),
  adminController.getMRLComplianceOverview
);

router.get(
  '/super-admin/trends-reports',
  protect,
  authorize('super_admin'),
  adminController.getTrendsAndReports
);

router.get(
  '/super-admin/district-wise-amu',
  protect,
  authorize('super_admin'),
  adminController.getDistrictWiseAMU
);

router.post(
  '/super-admin/generate-custom-report',
  protect,
  authorize('super_admin'),
  adminController.generateCustomReport
);

router.post(
  '/super-admin/export-report',
  protect,
  authorize('super_admin'),
  adminController.exportReport
);

router.post(
  '/super-admin/schedule-email-report',
  protect,
  authorize('super_admin'),
  adminController.scheduleEmailReport
);

router.post(
  '/super-admin/generate-shareable-link',
  protect,
  authorize('super_admin'),
  adminController.generateShareableLink
);

router.get(
  '/super-admin/ai-dashboard-insights-data',
  protect,
  authorize('super_admin'),
  adminController.getAIDashboardInsightsData
);

// State Admin Routes
router.get(
  '/state-admin/dashboard',
  protect,
  authorize('state_admin'),
  adminController.getStateAdminDashboard
);

router.post(
  '/state-admin/create-district-admin',
  protect,
  authorize('state_admin'),
  adminController.createDistrictAdmin
);

router.get(
  '/state-admin/district-admins',
  protect,
  authorize('state_admin'),
  adminController.getDistrictAdmins
);

router.put(
  '/state-admin/district-admins/:id',
  protect,
  authorize('state_admin'),
  adminController.updateDistrictAdmin
);

router.delete(
  '/state-admin/district-admins/:id',
  protect,
  authorize('state_admin'),
  adminController.deleteDistrictAdmin
);

router.get(
  '/state-admin/analytics',
  protect,
  authorize('state_admin'),
  adminController.getStateAnalytics
);

router.get(
  '/state-admin/district-wise-amu',
  protect,
  authorize('state_admin'),
  adminController.getStateDistrictWiseAMU
);

router.get(
  '/state-admin/district-wise-mrl',
  protect,
  authorize('state_admin'),
  adminController.getStateDistrictWiseMRL
);

// District Admin Routes
router.get(
  '/district-admin/dashboard',
  protect,
  authorize('district_admin'),
  adminController.getDistrictAdminDashboard
);

router.get(
  '/district-admin/analytics',
  protect,
  authorize('district_admin'),
  adminController.getDistrictAnalytics
);

router.get(
  '/district-admin/treatment-logs',
  protect,
  authorize('district_admin'),
  adminController.getTreatmentLogs
);

// Shared Admin Routes (accessible by all admin levels)
router.get(
  '/farms',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getFarmsList
);

router.get(
  '/farms/:farmerId/animals',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getFarmAnimals
);

router.get(
  '/veterinarians',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getVeterinariansList
);

router.get(
  '/veterinarians/:vetId/metrics',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getVeterinarianMetrics
);

router.patch(
  '/farms/:farmerId/block',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.blockUnblockFarm
);

router.patch(
  '/veterinarians/:vetId/block',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.blockUnblockVet
);

router.get(
  '/veterinarians/alerts',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getVeterinarianAlerts
);

router.get(
  '/veterinarians/ai-insights',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getVeterinarianAIInsights
);

router.get(
  '/veterinarians/prescriptions',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getAllVeterinarianPrescriptions
);

router.get(
  '/labs',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getLabsList
);

router.get(
  '/alerts',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getAIAlerts
);

router.get(
  '/blockchain-logs',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getBlockchainLogs
);

router.get(
  '/blockchain-stats',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getBlockchainStats
);

router.get(
  '/blockchain-tampering-alerts',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getTamperingAlerts
);

router.get(
  '/blockchain-chain-integrity',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getChainIntegrityTimeline
);

router.get(
  '/blockchain-district-integrity',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  adminController.getDistrictWiseIntegrity
);

router.get(
  '/verify-treatment/:treatmentId',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin', 'vet', 'farmer'),
  adminController.verifyTreatmentRecord
);

router.get(
  '/verify-record/:identifier',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin', 'vet', 'farmer'),
  adminController.verifyRecord
);

// News Management Routes (Admin only)
const newsController = require('../controllers/newsController');
router.post(
  '/news',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  newsController.uploadImage,
  newsController.createNews
);

router.put(
  '/news/:id',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  newsController.uploadImage,
  newsController.updateNews
);

router.delete(
  '/news/:id',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  newsController.deleteNews
);

// ML Model Verification Routes
router.get(
  '/ml-verification/status',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin', 'vet'),
  mlVerificationController.checkMLModelStatus
);

router.get(
  '/ml-verification/alerts/:prescriptionId',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin', 'vet'),
  mlVerificationController.getPrescriptionAlerts
);

router.post(
  '/ml-verification/test-prediction',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin', 'vet'),
  mlVerificationController.testMLPrediction
);

router.get(
  '/ml-verification/recent-alerts',
  protect,
  authorize('super_admin', 'state_admin', 'district_admin'),
  mlVerificationController.getRecentMLAlerts
);

module.exports = router;

