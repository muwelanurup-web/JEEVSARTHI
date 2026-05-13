const treatmentService = require('../services/treatmentService');
const { CREATED, SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/treatments
 * @desc    Add treatment
 */
exports.addTreatment = async (req, res, next) => {
  try {
    const { VET, FARMER } = require('../constants/roles');
    
    // If user is a vet, use farmerId from body and set vetId to user.id
    // If user is a farmer, use user.id as farmerId
    const treatmentData = {
      ...req.body,
      farmerId: req.user.role === VET ? req.body.farmerId : req.user.id,
      vetId: req.user.role === VET ? req.user.id : (req.body.vetId || null),
    };
    
    // Validate farmerId is provided for vets
    if (req.user.role === VET && !treatmentData.farmerId) {
      return res.status(400).json({
        success: false,
        message: 'Farmer ID is required when adding prescription as a veterinarian',
      });
    }
    
    // Pass io instance to service if needed
    const io = req.app.get('io');
    const result = await treatmentService.addTreatment(treatmentData, io);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/treatments
 * @desc    Get treatments
 */
exports.getTreatments = async (req, res, next) => {
  try {
    const result = await treatmentService.getTreatments(
      req.user.id,
      req.user.role,
      req.query
    );
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/treatments/drugs/search
 * @desc    Search drugs
 */
exports.searchDrugs = async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q) {
      return res.status(400).json({
        success: false,
        message: 'Search query is required',
      });
    }
    const result = await treatmentService.searchDrugs(q);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/treatments/drugs/:drugName
 * @desc    Get drug by name
 */
exports.getDrugByName = async (req, res, next) => {
  try {
    const { drugName } = req.params;
    const drug = await treatmentService.getDrugByName(drugName);
    if (!drug) {
      return res.status(404).json({
        success: false,
        message: 'Drug not found',
      });
    }
    res.status(SUCCESS).json({
      success: true,
      data: drug,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/treatments/:id
 * @desc    Get treatment by ID
 */
exports.getTreatmentById = async (req, res, next) => {
  try {
    const result = await treatmentService.getTreatmentById(
      req.params.id,
      req.user.id,
      req.user.role
    );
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
 * @route   PUT /api/treatments/:id
 * @desc    Update treatment
 */
exports.updateTreatment = async (req, res, next) => {
  try {
    const result = await treatmentService.updateTreatment(
      req.params.id,
      req.user.id,
      req.body
    );
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   DELETE /api/treatments/:id
 * @desc    Delete treatment
 */
exports.deleteTreatment = async (req, res, next) => {
  try {
    const result = await treatmentService.deleteTreatment(
      req.params.id,
      req.user.id
    );
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

