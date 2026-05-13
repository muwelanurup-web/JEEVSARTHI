/**
 * ML Model Verification Controller
 * Provides endpoints to verify ML model integration and alert generation
 */

const Alert = require('../models/Alert');
const Prescription = require('../models/Prescription');
const { SUCCESS, BAD_REQUEST, NOT_FOUND, SERVER_ERROR } = require('../constants/statusCodes');
const { getMLPrediction } = require('../services/mlPredictionService');
const Animal = require('../models/Animal');
const Drug = require('../models/Drug');

/**
 * @route   GET /api/admin/ml-verification/status
 * @desc    Check ML model connection status
 */
exports.checkMLModelStatus = async (req, res) => {
  try {
    const MILK_MODEL_URL = process.env.MILK_MODEL_URL || process.env.ML_SERVICE_URL || 'http://localhost:8000';
    const MILK_MODEL_API_KEY = process.env.MILK_MODEL_API_KEY || '';
    const axios = require('axios');

    try {
      // Prepare headers with API key if available
      const headers = {};
      if (MILK_MODEL_API_KEY) {
        headers['X-API-Key'] = MILK_MODEL_API_KEY;
      }
      
      // Check health endpoint
      const healthResponse = await axios.get(`${MILK_MODEL_URL}/health`, {
        timeout: 5000,
        headers: headers,
      });

      return res.status(SUCCESS).json({
        success: true,
        message: 'ML Model is accessible',
        data: {
          status: 'connected',
          mlModelUrl: MILK_MODEL_URL,
          healthCheck: healthResponse.data,
          timestamp: new Date(),
        },
      });
    } catch (error) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'ML Model is not accessible',
        error: error.message,
        data: {
          status: 'disconnected',
          mlModelUrl: MILK_MODEL_URL,
          timestamp: new Date(),
        },
      });
    }
  } catch (error) {
    console.error('Error checking ML model status:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error checking ML model status',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/admin/ml-verification/alerts/:prescriptionId
 * @desc    Get all alerts generated for a specific prescription
 */
exports.getPrescriptionAlerts = async (req, res) => {
  try {
    const { prescriptionId } = req.params;

    // Verify prescription exists
    const prescription = await Prescription.findById(prescriptionId);
    if (!prescription) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Prescription not found',
      });
    }

    // Get all alerts for this prescription
    const alerts = await Alert.find({ prescriptionId })
      .sort({ createdAt: -1 })
      .lean();

    // Count alerts by type
    const alertsByType = {
      withdrawal: alerts.filter((a) => a.title.includes('Withdrawal')),
      mrlRisk: alerts.filter((a) => a.title.includes('MRL Risk')),
      amuRisk: alerts.filter((a) => a.title.includes('AMU')),
      banned: alerts.filter((a) => a.title.includes('Banned')),
      other: alerts.filter(
        (a) =>
          !a.title.includes('Withdrawal') &&
          !a.title.includes('MRL Risk') &&
          !a.title.includes('AMU') &&
          !a.title.includes('Banned')
      ),
    };

    return res.status(SUCCESS).json({
      success: true,
      message: 'Alerts retrieved successfully',
      data: {
        prescriptionId,
        totalAlerts: alerts.length,
        alerts,
        alertsByType: {
          withdrawal: alertsByType.withdrawal.length,
          mrlRisk: alertsByType.mrlRisk.length,
          amuRisk: alertsByType.amuRisk.length,
          banned: alertsByType.banned.length,
          other: alertsByType.other.length,
        },
        alertsWithMLPrediction: alerts.filter((a) => a.metadata?.mlPrediction).length,
        createdAt: prescription.createdAt,
        alertsGeneratedAt: alerts.length > 0 ? alerts[0].createdAt : null,
      },
    });
  } catch (error) {
    console.error('Error getting prescription alerts:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error getting prescription alerts',
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/admin/ml-verification/test-prediction
 * @desc    Test ML prediction with sample data
 */
exports.testMLPrediction = async (req, res) => {
  try {
    const {
      animalId,
      drugName,
      dosage = 5.0,
      frequency = 'twice',
      duration = 3,
      symptoms = 'Mastitis',
    } = req.body;

    // Get animal data
    let animal;
    if (animalId) {
      animal = await Animal.findById(animalId).lean();
      if (!animal) {
        return res.status(NOT_FOUND).json({
          success: false,
          message: 'Animal not found',
        });
      }
    } else {
      // Use default test animal data
      animal = {
        breed: 'HolsteinFriesian',
        weight: 500,
        ageYears: 4.5,
        lactationStage: 'mid',
        species: 'cow',
      };
    }

    // Get drug data
    let drug;
    if (drugName) {
      drug = await Drug.findOne({
        drugName: drugName.toUpperCase(),
        isActive: true,
      }).lean();

      if (!drug) {
        return res.status(NOT_FOUND).json({
          success: false,
          message: `Drug "${drugName}" not found in database`,
        });
      }
    } else {
      // Use default test drug
      drug = await Drug.findOne({ drugName: 'ENROFLOXACIN', isActive: true }).lean();
      if (!drug) {
        return res.status(NOT_FOUND).json({
          success: false,
          message: 'Default test drug not found. Please specify a drugName.',
        });
      }
    }

    // Make ML prediction
    const mlResult = await getMLPrediction({
      animal,
      drug,
      dosage: parseFloat(dosage),
      frequency,
      duration: parseInt(duration),
      symptoms: symptoms || '',
    });

    return res.status(SUCCESS).json({
      success: true,
      message: 'ML prediction test completed',
      data: {
        input: {
          animal: {
            breed: animal.breed,
            weight: animal.weight,
            ageYears: animal.ageYears,
            lactationStage: animal.lactationStage,
            species: animal.species,
          },
          drug: {
            drugName: drug.drugName,
            category: drug.category,
            withdrawalPeriodMilk: drug.withdrawalPeriodMilk,
          },
          dosage,
          frequency,
          duration,
          symptoms,
        },
        mlPrediction: mlResult,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Error testing ML prediction:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error testing ML prediction',
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

/**
 * @route   GET /api/admin/ml-verification/recent-alerts
 * @desc    Get recent alerts with ML predictions
 */
exports.getRecentMLAlerts = async (req, res) => {
  try {
    const { limit = 10 } = req.query;

    // Get recent alerts that have ML predictions
    const alerts = await Alert.find({
      prescriptionId: { $exists: true },
      'metadata.mlPrediction': { $exists: true },
    })
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .populate('prescriptionId', 'disease symptoms medicines')
      .populate('animalId', 'pashuAadhaarId breed species')
      .populate('farmerId', 'name phone')
      .lean();

    // Analyze alerts
    const analysis = {
      total: alerts.length,
      byType: {},
      bySeverity: {},
      withWithdrawalAlert: 0,
      withMRLRiskAlert: 0,
      withAMURiskAlert: 0,
    };

    alerts.forEach((alert) => {
      // Count by type
      analysis.byType[alert.type] = (analysis.byType[alert.type] || 0) + 1;

      // Count by severity
      analysis.bySeverity[alert.severity] = (analysis.bySeverity[alert.severity] || 0) + 1;

      // Count specific alert types
      if (alert.title.includes('Withdrawal')) analysis.withWithdrawalAlert++;
      if (alert.title.includes('MRL Risk')) analysis.withMRLRiskAlert++;
      if (alert.title.includes('AMU')) analysis.withAMURiskAlert++;
    });

    return res.status(SUCCESS).json({
      success: true,
      message: 'Recent ML alerts retrieved',
      data: {
        alerts,
        analysis,
        timestamp: new Date(),
      },
    });
  } catch (error) {
    console.error('Error getting recent ML alerts:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error getting recent ML alerts',
      error: error.message,
    });
  }
};

