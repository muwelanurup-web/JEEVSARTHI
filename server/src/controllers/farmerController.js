const farmerService = require('../services/farmerService');
const { getFarmerRewardPoints, getRewardPointsHistory } = require('../services/rewardPointService');
const { CREATED, SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/farmer/animals
 * @desc    Register new animal
 */
exports.registerAnimal = async (req, res, next) => {
  try {
    const result = await farmerService.registerAnimal(req.user.id, req.body);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/animals
 * @desc    Get farmer's animals
 */
exports.getAnimals = async (req, res, next) => {
  try {
    const result = await farmerService.getFarmerAnimals(req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/farmer/animals/:id
 * @desc    Update farmer's animal
 */
exports.updateAnimal = async (req, res, next) => {
  try {
    const result = await farmerService.updateAnimal(req.params.id, req.user.id, req.body);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/farmer/animals/:id
 * @desc    Delete farmer's animal
 */
exports.deleteAnimal = async (req, res, next) => {
  try {
    const result = await farmerService.deleteAnimal(req.params.id, req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/dashboard
 * @desc    Get farmer dashboard
 */
exports.getDashboard = async (req, res, next) => {
  try {
    const result = await farmerService.getFarmerDashboard(req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/alerts
 * @desc    Get farmer alerts
 */
exports.getAlerts = async (req, res, next) => {
  try {
    const result = await farmerService.getFarmerAlerts(req.user.id, req.query);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/farmer/alerts/:id/read
 * @desc    Mark alert as read
 */
exports.markAlertAsRead = async (req, res, next) => {
  try {
    const result = await farmerService.markAlertAsRead(req.params.id, req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/farmer/alerts/:id
 * @desc    Delete alert
 */
exports.deleteAlert = async (req, res, next) => {
  try {
    const result = await farmerService.deleteAlert(req.params.id, req.user.id);
    const statusCode = result.success ? SUCCESS : 404;
    res.status(statusCode).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/profile
 * @desc    Get farmer profile
 */
exports.getProfile = async (req, res, next) => {
  try {
    const result = await farmerService.getFarmerProfile(req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/farmer/profile
 * @desc    Update farmer profile
 */
exports.updateProfile = async (req, res, next) => {
  try {
    const result = await farmerService.updateFarmerProfile(req.user.id, req.body);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/animals/:pashuAadhaarId
 * @desc    Get animal by Pashu Aadhaar ID (public access for QR scanning)
 */
exports.getAnimalByPashuAadhaarId = async (req, res, next) => {
  try {
    const result = await farmerService.getAnimalByPashuAadhaarId(req.params.pashuAadhaarId);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/mrl-overview
 * @desc    Get MRL Usage Overview
 */
exports.getMRLOverview = async (req, res, next) => {
  try {
    const result = await farmerService.getMRLOverview(req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/by-aadhaar/:aadhaarNumber
 * @desc    Get farmer by Aadhaar number (for vet prescription)
 */
exports.getFarmerByAadhaar = async (req, res, next) => {
  try {
    const { aadhaarNumber } = req.params;
    const result = await farmerService.getFarmerByAadhaar(aadhaarNumber);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/by-aadhaar-or-mobile/:aadhaarOrMobile
 * @desc    Get farmer by Aadhaar or Mobile number (for lab reports)
 */
exports.getFarmerByAadhaarOrMobile = async (req, res, next) => {
  try {
    const { aadhaarOrMobile } = req.params;
    const result = await farmerService.getFarmerByAadhaarOrMobile(aadhaarOrMobile);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(404).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/reward-points
 * @desc    Get farmer's reward points summary
 */
exports.getRewardPoints = async (req, res, next) => {
  try {
    const result = await getFarmerRewardPoints(req.user.id);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/farmer/reward-points/history
 * @desc    Get farmer's reward points history
 */
exports.getRewardPointsHistory = async (req, res, next) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const skip = parseInt(req.query.skip) || 0;
    const result = await getRewardPointsHistory(req.user.id, limit, skip);
    if (result.success) {
      res.status(SUCCESS).json(result);
    } else {
      res.status(400).json(result);
    }
  } catch (error) {
    next(error);
  }
};

