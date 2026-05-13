const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const didAuthController = require('../controllers/didAuthController');
const { protect } = require('../middleware/auth');

router.post('/register', authController.register);
router.post('/login', authController.login);
router.post('/google', authController.googleAuth);
router.post('/phone/send-otp', authController.sendPhoneOTP);
router.post('/phone/verify-otp', authController.verifyPhoneOTP);
router.get('/me', protect, authController.getMe);
router.put('/change-password', protect, authController.changePassword);

// DID Authentication Routes
router.post('/did/signup', didAuthController.didSignup);
router.post('/did/get-challenge', didAuthController.getChallenge);
router.post('/did/verify-login', didAuthController.verifyLogin);
router.post('/did/lookup-by-mobile', didAuthController.lookupByMobile);
router.post('/did/lookup-by-farmer-id', didAuthController.lookupByFarmerId);
router.put('/did/update-role', didAuthController.updateRole);

module.exports = router;

