const labTestService = require('../services/labTestService');
const { CREATED, SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/lab-tests
 * @desc    Vet orders a lab test
 * @access  Private (Vet)
 */
exports.createLabTest = async (req, res, next) => {
  try {
    if (req.user.role !== 'vet') {
      return res.status(403).json({
        success: false,
        message: 'Only veterinarians can order lab tests',
      });
    }

    const result = await labTestService.createLabTest(req.body, req.user.id);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/lab-tests
 * @desc    Get lab tests with filters
 * @access  Private
 */
exports.getLabTests = async (req, res, next) => {
  try {
    const filters = {
      status: req.query.status,
      animalId: req.query.animalId,
      vetId: req.query.vetId,
      labId: req.query.labId,
    };

    // Remove undefined filters
    Object.keys(filters).forEach((key) => {
      if (filters[key] === undefined) delete filters[key];
    });

    // Role-based filtering
    if (req.user.role === 'vet') {
      filters.vetId = req.user.id;
    } else if (req.user.role === 'lab') {
      // Lab tech can see all tests, but filter by status if needed
      if (!filters.status) {
        filters.status = 'PENDING'; // Default to pending for lab dashboard
      }
    }

    const result = await labTestService.getLabTests(filters);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/lab-tests/:id
 * @desc    Get single lab test by ID
 * @access  Private
 */
exports.getLabTestById = async (req, res, next) => {
  try {
    const result = await labTestService.getLabTestById(req.params.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/lab-tests/:id/result
 * @desc    Lab Technician enters test result
 * @access  Private (Lab Technician)
 */
exports.updateLabTestResult = async (req, res, next) => {
  try {
    if (req.user.role !== 'lab') {
      return res.status(403).json({
        success: false,
        message: 'Only lab technicians can submit test results',
      });
    }

    const result = await labTestService.updateLabTestResult(
      req.params.id,
      req.body,
      req.user.id
    );
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/lab-tests/:id/cancel
 * @desc    Cancel a lab test
 * @access  Private
 */
exports.cancelLabTest = async (req, res, next) => {
  try {
    const result = await labTestService.cancelLabTest(req.params.id, req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

