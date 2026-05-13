const axios = require('axios');
const crypto = require('crypto');
const User = require('../models/User');
const otpStore = require('../utils/otpStore');
const { generateToken } = require('../utils/token');

/**
 * @route   POST /api/recovery/request-otp
 * @desc    Request WhatsApp OTP for account recovery
 */
exports.requestRecoveryOTP = async (req, res, next) => {
  try {
    const { mobile } = req.body;

    if (!mobile) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number is required',
      });
    }

    // Clean mobile number (remove spaces, dashes, country code, etc.)
    let cleanMobile = mobile.replace(/\D/g, '');
    
    // Remove country code if present (91 for India)
    if (cleanMobile.startsWith('91') && cleanMobile.length === 12) {
      cleanMobile = cleanMobile.slice(2);
    }
    
    // Ensure it's 10 digits
    if (cleanMobile.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number',
      });
    }

    // Find user by mobile number - try multiple formats
    // Phone might be stored as: "1234567890", "+911234567890", "91-1234567890", etc.
    // First, try exact match with cleaned number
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
    
    // If still not found, try regex search (phone ends with the 10 digits)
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
      console.log(`❌ Recovery: No user found with mobile: ${cleanMobile}`);
      return res.status(404).json({
        success: false,
        message: 'No account found with this mobile number. Please make sure you entered the correct mobile number used during signup.',
      });
    }

    // Check if user has DID (DID-based user)
    // If user doesn't have DID, we can still allow recovery and create DID for them
    if (!user.did) {
      console.log(`⚠️ Recovery: User found but no DID. User ID: ${user._id}, Phone: ${user.phone}`);
      console.log(`ℹ️ Will create DID during recovery process`);
      // Allow recovery - we'll create DID during OTP verification
    } else {
      console.log(`✅ Recovery: User found with DID. User ID: ${user._id}, DID: ${user.did}`);
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();

    // Save OTP temporarily (expires in 10 minutes)
    otpStore.set(cleanMobile, {
      otp,
      expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      userId: user._id,
    });

    // Send WhatsApp OTP using WhatsApp Cloud API
    // Using plain text message (can switch to template later if needed)
    try {
      const whatsappResponse = await axios.post(
        `https://graph.facebook.com/v18.0/${process.env.WA_PHONE_ID}/messages`,
        {
          messaging_product: 'whatsapp',
          to: `91${cleanMobile}`, // Add country code (India: 91)
          type: 'text',
          text: {
            body: `🔐 Your JeevSarthi Recovery OTP\n\nOTP: ${otp}\n\n⏰ Valid for 10 minutes\n\n⚠️ Do not share this OTP with anyone.`,
          },
        },
        {
          headers: {
            Authorization: `Bearer ${process.env.WA_TOKEN}`,
            'Content-Type': 'application/json',
          },
        }
      );

      console.log('✅ WhatsApp OTP sent successfully:', whatsappResponse.data);
    } catch (whatsappError) {
      console.error('❌ WhatsApp API Error:', whatsappError.response?.data || whatsappError.message);
      // Still return success to user (OTP is generated and stored)
      // User can manually check WhatsApp or try again
      // In production, you might want to handle this differently
    }

    res.json({
      success: true,
      message: 'OTP sent to your WhatsApp',
    });
  } catch (error) {
    console.error('Request OTP Error:', error);
    next(error);
  }
};

/**
 * @route   POST /api/recovery/verify-otp
 * @desc    Verify OTP and generate new DID identity
 */
exports.verifyRecoveryOTP = async (req, res, next) => {
  try {
    const { mobile, otp } = req.body;

    if (!mobile || !otp) {
      return res.status(400).json({
        success: false,
        message: 'Mobile number and OTP are required',
      });
    }

    // Clean mobile number (remove spaces, dashes, country code, etc.)
    let cleanMobile = mobile.replace(/\D/g, '');
    
    // Remove country code if present (91 for India)
    if (cleanMobile.startsWith('91') && cleanMobile.length === 12) {
      cleanMobile = cleanMobile.slice(2);
    }
    
    // Ensure it's 10 digits
    if (cleanMobile.length !== 10) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 10-digit mobile number',
      });
    }

    // Get stored OTP data
    const storedData = otpStore.get(cleanMobile);

    if (!storedData) {
      return res.status(400).json({
        success: false,
        message: 'OTP expired or not found. Please request a new OTP',
      });
    }

    // Check if OTP expired
    if (storedData.expiresAt < Date.now()) {
      otpStore.delete(cleanMobile);
      return res.status(400).json({
        success: false,
        message: 'OTP has expired. Please request a new OTP',
      });
    }

    // Verify OTP
    if (storedData.otp !== otp) {
      return res.status(400).json({
        success: false,
        message: 'Invalid OTP. Please try again',
      });
    }

    // OTP verified - delete from store
    otpStore.delete(cleanMobile);

    // Find user
    const user = await User.findById(storedData.userId);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Generate NEW private key (32 bytes = 256 bits)
    const privateKey = crypto.randomBytes(32);

    // Generate new DID from private key
    const pubKeyHash = crypto
      .createHash('sha256')
      .update(privateKey)
      .digest('hex');

    const newDID = `did:farmapp:${pubKeyHash.slice(0, 20)}`;

    // Convert private key to base64 for storage
    const privateKeyBase64 = privateKey.toString('base64');

    // Update user's DID (create if doesn't exist, update if exists)
    // This allows recovery for users who didn't have DID before
    user.did = newDID;
    
    // If user didn't have farmerId, generate one
    if (!user.farmerId) {
      const farmerId = `F${Date.now().toString().slice(-8)}${Math.floor(Math.random() * 1000).toString().padStart(3, '0')}`;
      user.farmerId = farmerId;
      console.log(`✅ Recovery: Generated new farmerId: ${farmerId}`);
    }
    
    // We don't store the actual private key on server - it's only sent to client
    // The client will store it securely in SecureStore

    await user.save();
    
    console.log(`✅ Recovery: New DID created/updated. User ID: ${user._id}, New DID: ${newDID}`);

    // Generate token for immediate login
    const token = generateToken(user._id);

    res.json({
      success: true,
      message: 'Account recovered successfully',
      data: {
        privateKey: privateKeyBase64, // Send to client to store in SecureStore
        did: newDID,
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
    });
  } catch (error) {
    console.error('Verify OTP Error:', error);
    next(error);
  }
};

