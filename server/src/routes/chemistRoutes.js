const express = require('express');
const router = express.Router();
const prescriptionController = require('../controllers/prescriptionController');
const { protect } = require('../middleware/auth');
const { authorize } = require('../middleware/role');
const { CHEMIST } = require('../constants/roles');

// Chemist routes - all protected with chemist role
router.get('/dashboard', protect, authorize(CHEMIST), prescriptionController.getChemistDashboard);
router.get('/pending-prescriptions', protect, authorize(CHEMIST), prescriptionController.getChemistPendingPrescriptions);
router.get('/prescriptions/history', protect, authorize(CHEMIST), prescriptionController.getChemistPrescriptionHistory);
router.get('/scan/:qrCode', protect, authorize(CHEMIST), prescriptionController.scanQRGetPrescriptions);
router.put('/prescription/:id/chemist-done', protect, authorize(CHEMIST), prescriptionController.markChemistDone);

module.exports = router;

