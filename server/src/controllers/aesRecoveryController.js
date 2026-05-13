const aesRecoveryService = require('../services/aesRecoveryService');

/**
 * @route   POST /api/recovery/aes/request-key
 * @desc    Request encrypted private key for AES recovery
 */
exports.requestEncryptedKey = async (req, res, next) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required',
      });
    }

    const result = await aesRecoveryService.requestEncryptedKey(mobile);
    res.json(result);
  } catch (error) {
    console.error('Request Encrypted Key Error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Failed to retrieve encrypted key',
    });
  }
};

/**
 * @route   POST /api/recovery/aes/verify
 * @desc    Verify decrypted private key and login user
 */
exports.verifyDecryptedKey = async (req, res, next) => {
  try {
    const { mobile, did } = req.body;

    if (!mobile || !did) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and DID are required',
      });
    }

    const result = await aesRecoveryService.verifyDecryptedKey(mobile, did);
    res.json(result);
  } catch (error) {
    console.error('Verify Decrypted Key Error:', error);
    res.status(400).json({
      success: false,
      message: error.message || 'Verification failed',
    });
  }
};

