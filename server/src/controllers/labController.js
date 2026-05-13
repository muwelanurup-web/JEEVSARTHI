const labService = require('../services/labService');
const { CREATED, SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/lab/tests
 * @desc    Upload test result (MRL test)
 */
exports.uploadTestResult = async (req, res, next) => {
  try {
    const testData = {
      ...req.body,
      labOfficerId: req.user.id,
    };
    const result = await labService.uploadTestResult(testData);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/lab/tests/order
 * @desc    Order a lab test (from vet)
 */
exports.orderTest = async (req, res, next) => {
  try {
    const result = await labService.orderTest(req.body, req.user.id);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/lab/tests
 * @desc    Get lab tests (both MRL tests and test orders)
 */
exports.getLabTests = async (req, res, next) => {
  try {
    const result = await labService.getLabTests(req.query);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/lab/tests/:id
 * @desc    Get test details
 */
exports.getTestDetails = async (req, res, next) => {
  try {
    const result = await labService.getTestDetails(req.params.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PATCH /api/lab/tests/:id/status
 * @desc    Update test status
 */
exports.updateTestStatus = async (req, res, next) => {
  try {
    const result = await labService.updateTestStatus(req.params.id, req.body.status, req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/lab/reports
 * @desc    Upload lab report
 */
exports.uploadLabReport = async (req, res, next) => {
  try {
    // Parse JSON data if sent as string in FormData
    let reportData;
    if (req.body.data) {
      try {
        reportData = typeof req.body.data === 'string' ? JSON.parse(req.body.data) : req.body.data;
      } catch (e) {
        reportData = req.body;
      }
    } else {
      reportData = req.body;
    }

    reportData.labOfficerId = req.user.id;
    const result = await labService.uploadLabReport(reportData, req.files);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   GET /api/lab/dashboard
 * @desc    Get lab dashboard
 */
exports.getDashboard = async (req, res, next) => {
  try {
    const result = await labService.getLabDashboard(req.user.id);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

