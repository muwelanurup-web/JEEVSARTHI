const User = require('../models/User');
const { generateToken } = require('../utils/token');
const crypto = require('crypto');

/**
 * Request encrypted private key for recovery
 * @param {string} mobile - User's mobile number
 * @returns {Object} Encrypted private key and related data
 */
const requestEncryptedKey = async (mobile) => {
  // Clean mobile number
  let cleanMobile = mobile.replace(/\D/g, '');
  
  // Remove country code if present (91 for India)
  if (cleanMobile.startsWith('91') && cleanMobile.length === 12) {
    cleanMobile = cleanMobile.slice(2);
  }
  
  // Ensure it's 10 digits
  if (cleanMobile.length !== 10) {
    throw new Error('Please enter a valid 10-digit mobile number');
  }

  // Find user by mobile number - try multiple formats
  let user = await User.findOne({ phone: cleanMobile });
  
  // If not found, try with country code variations
  if (!user) {
    user = await User.findOne({ 
      $or: [
        { phone: `+91${cleanMobile}` },
        { phone: `91${cleanMobile}` },
        { phone: `91-${cleanMobile}` },
        { phone: `+91-${cleanMobile}` },
      ]
    });
  }
  
  // If still not found, try regex search
  if (!user) {
    user = await User.findOne({ 
      phone: { $regex: new RegExp(`${cleanMobile}$`) }
    });
  }
  
  // If still not found, try searching in FarmerProfile
  if (!user) {
    const FarmerProfile = require('../models/FarmerProfile');
    const farmerProfile = await FarmerProfile.findOne({
      $or: [
        { mobileNumber: cleanMobile },
        { mobileNumber: { $regex: new RegExp(`${cleanMobile}$`) } }
      ]
    }).populate('farmerId');
    
    if (farmerProfile && farmerProfile.farmerId) {
      user = await User.findById(farmerProfile.farmerId);
    }
  }
  
  if (!user) {
    throw new Error('No account found with this mobile number');
  }

  // Check if user has encrypted private key
  if (!user.encryptedPrivateKey) {
    throw new Error('Encrypted backup not available for this account. Please use WhatsApp OTP recovery.');
  }

  // Generate public key hash from DID (for verification)
  const publicKeyHash = user.did.replace('did:farmapp:', '');

  return {
    success: true,
    data: {
      encryptedPrivateKey: user.encryptedPrivateKey,
      did: user.did,
      publicKey: publicKeyHash,
      mobile: cleanMobile,
    },
  };
};

/**
 * Verify decrypted private key and login user
 * This is called after user successfully decrypts private key on device
 * @param {string} mobile - User's mobile number
 * @param {string} did - User's DID (for verification)
 * @returns {Object} Token and user data
 */
const verifyDecryptedKey = async (mobile, did) => {
  // Clean mobile number
  let cleanMobile = mobile.replace(/\D/g, '');
  
  // Remove country code if present
  if (cleanMobile.startsWith('91') && cleanMobile.length === 12) {
    cleanMobile = cleanMobile.slice(2);
  }
  
  // Find user
  let user = await User.findOne({ phone: cleanMobile });
  
  if (!user) {
    user = await User.findOne({ 
      $or: [
        { phone: `+91${cleanMobile}` },
        { phone: `91${cleanMobile}` },
        { phone: { $regex: new RegExp(`${cleanMobile}$`) } }
      ]
    });
  }
  
  if (!user) {
    throw new Error('User not found');
  }

  // Verify DID matches
  if (user.did !== did) {
    throw new Error('DID verification failed');
  }

  // Generate token for immediate login
  const token = generateToken(user._id);

  return {
    success: true,
    message: 'Account recovered successfully',
    data: {
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email?.includes('@jeevsarthi.did') ? undefined : user.email,
        phone: user.phone,
        role: user.role,
        did: user.did,
        farmerId: user.farmerId,
        village: user.village,
        state: user.state || undefined,
        district: user.district || undefined,
      },
    },
  };
};

module.exports = {
  requestEncryptedKey,
  verifyDecryptedKey,
};

