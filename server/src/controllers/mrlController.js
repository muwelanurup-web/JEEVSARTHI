const mrlService = require('../services/mrlService');
const MRLData = require('../models/MRLData');
const { SUCCESS, CREATED } = require('../constants/statusCodes');

/**
 * @route   GET /api/mrl/dashboard
 * @desc    Admin MRL Monitoring Dashboard
 * @access  Private (Admin)
 */
exports.getMRLDashboard = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin' && req.user.role !== 'regulator') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin access required.',
      });
    }

    const stats = await mrlService.getMRLDashboardStats();
    res.status(SUCCESS).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/mrl/data
 * @desc    Get all MRL data
 * @access  Private (Admin, Lab)
 */
exports.getMRLData = async (req, res, next) => {
  try {
    const mrlData = await MRLData.find().sort({ substance: 1, species: 1 });
    res.status(SUCCESS).json({
      success: true,
      data: mrlData,
      count: mrlData.length,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/mrl/data
 * @desc    Create new MRL data entry
 * @access  Private (Admin)
 */
exports.createMRLData = async (req, res, next) => {
  try {
    if (req.user.role !== 'super_admin' && req.user.role !== 'regulator') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin access required.',
      });
    }

    const mrlRecord = await MRLData.create(req.body);
    res.status(CREATED).json({
      success: true,
      message: 'MRL data created successfully',
      data: mrlRecord,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/mrl/check
 * @desc    Check MRL compliance for a residue
 * @access  Private (Lab)
 */
exports.checkMRL = async (req, res, next) => {
  try {
    const { substance, value, unit, species, sample } = req.query;

    if (!substance || !value || !unit || !species || !sample) {
      return res.status(400).json({
        success: false,
        message: 'Missing required parameters: substance, value, unit, species, sample',
      });
    }

    const result = await mrlService.checkMRLCompliance({
      substance,
      value: parseFloat(value),
      unit,
      species,
      sample,
    });

    res.status(SUCCESS).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

