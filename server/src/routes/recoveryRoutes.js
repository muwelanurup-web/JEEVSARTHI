const express = require('express');
const router = express.Router();
const {
  requestRecoveryOTP,
  verifyRecoveryOTP,
} = require('../controllers/recoveryController');
const {
  requestEncryptedKey,
  verifyDecryptedKey,
} = require('../controllers/aesRecoveryController');

/**
 * @route   POST /api/recovery/request-otp
 * @desc    Request WhatsApp OTP for account recovery
 * @access  Public
 */
router.post('/request-otp', requestRecoveryOTP);

/**
 * @route   POST /api/recovery/verify-otp
 * @desc    Verify OTP and generate new DID identity
 * @access  Public
 */
router.post('/verify-otp', verifyRecoveryOTP);

/**
 * @route   POST /api/recovery/aes/request-key
 * @desc    Request encrypted private key for AES recovery (PIN-based)
 * @access  Public
 */
router.post('/aes/request-key', requestEncryptedKey);

/**
 * @route   POST /api/recovery/aes/verify
 * @desc    Verify decrypted private key and login user
 * @access  Public
 */
router.post('/aes/verify', verifyDecryptedKey);

module.exports = router;

