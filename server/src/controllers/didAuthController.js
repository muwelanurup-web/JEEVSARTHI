const didAuthService = require('../services/didAuthService');
const { CREATED, SUCCESS } = require('../constants/statusCodes');

/**
 * @route   POST /api/auth/did/signup
 * @desc    Register farmer with DID
 */
exports.didSignup = async (req, res, next) => {
  try {
    const result = await didAuthService.didSignup(req.body);
    res.status(CREATED).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/did/get-challenge
 * @desc    Get challenge for DID login
 */
exports.getChallenge = async (req, res, next) => {
  try {
    const { did } = req.body;
    const result = await didAuthService.getChallenge(did);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/did/verify-login
 * @desc    Verify signature and login
 */
exports.verifyLogin = async (req, res, next) => {
  try {
    const { did, signature } = req.body;
    const result = await didAuthService.verifyLogin(did, signature);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/did/lookup-by-mobile
 * @desc    Lookup DID by mobile number
 */
exports.lookupByMobile = async (req, res, next) => {
  try {
    const { mobile } = req.body;
    const result = await didAuthService.lookupByMobile(mobile);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   POST /api/auth/did/lookup-by-farmer-id
 * @desc    Lookup DID by Farmer ID
 */
exports.lookupByFarmerId = async (req, res, next) => {
  try {
    const { farmerId } = req.body;
    const result = await didAuthService.lookupByFarmerId(farmerId);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

/**
 * @route   PUT /api/auth/did/update-role
 * @desc    Update role for DID user
 */
exports.updateRole = async (req, res, next) => {
  try {
    const { did, role } = req.body;
    const result = await didAuthService.updateDIDUserRole(did, role);
    res.status(SUCCESS).json(result);
  } catch (error) {
    next(error);
  }
};

