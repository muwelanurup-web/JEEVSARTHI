const User = require('../models/User');
const { generateToken } = require('../utils/token');
const { LOGIN_SUCCESS, REGISTER_SUCCESS, INVALID_CREDENTIALS } = require('../constants/messages');
const { awardPoints } = require('./rewardPointService');

/**
 * Register new user
 */
const registerUser = async (userData) => {
  const { name, email, password, role, phone } = userData;

  // Block regulator registration - only admin can have regulator role
  if (role === 'regulator') {
    throw new Error('Regulator role cannot be registered. Please contact administrator.');
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new Error('User already exists with this email');
  }

  // Generate name from email if not provided
  const userName = name || email.split('@')[0] || 'User';

  // Create user - don't set location if not provided (prevents GeoJSON errors)
  const userPayload = {
    name: userName,
    email,
    password,
    role,
    phone: phone || '',
  };
  
  // Only add location if coordinates are provided
  // Don't set location field at all for regular users
  
  const user = await User.create(userPayload);

  // Award 10 points for new farmer account creation
  if (role === 'farmer') {
    try {
      await awardPoints(
        user._id,
        10,
        'bonus',
        'Welcome bonus - Account created',
        null,
        null
      );
    } catch (rewardError) {
      // Log error but don't fail registration
      console.error('Error awarding welcome points:', rewardError);
    }
  }

  // Generate token
  const token = generateToken(user._id);

  return {
    success: true,
    message: REGISTER_SUCCESS,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        state: user.state || undefined,
        district: user.district || undefined,
      },
      token,
    },
  };
};

/**
 * Login user
 */
const loginUser = async (email, password) => {
  // Find user with password (case-insensitive email search)
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  if (!user) {
    throw new Error(INVALID_CREDENTIALS);
  }

  // Check password
  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new Error(INVALID_CREDENTIALS);
  }

  // Check if user is active (default to true if not set)
  if (user.isActive === false) {
    throw new Error('User account is deactivated. Please contact administrator.');
  }

  // Ensure role is set
  if (!user.role) {
    throw new Error('User role is not set. Please complete your profile.');
  }

  // Generate token
  const token = generateToken(user._id);

  // Normalize role to lowercase
  const normalizedRole = user.role.toLowerCase().trim();

  return {
    success: true,
    message: LOGIN_SUCCESS,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: normalizedRole,
        phone: user.phone,
        avatar: user.avatar,
        state: user.state || undefined,
        district: user.district || undefined,
      },
      token,
    },
  };
};

/**
 * Get current user
 */
const getCurrentUser = async (userId) => {
  const user = await User.findById(userId).select('-password');
  
  if (!user) {
    throw new Error('User not found');
  }

  return {
    success: true,
    data: user,
  };
};

/**
 * Google OAuth login/register
 * Accepts either:
 * - { credential, role } - JWT token to verify
 * - { googleId, email, name, picture, role } - Decoded payload (from frontend)
 */
const { OAuth2Client } = require("google-auth-library");
const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

const googleAuth = async (data) => {
  let email, name, picture, sub, role;
  const isRegistration = data.role !== undefined && data.role !== null; // If role is provided, it's registration

  // Check if we received credential token or decoded payload
  if (data.credential) {
    // Backend verification (if GOOGLE_CLIENT_ID is configured)
    if (!process.env.GOOGLE_CLIENT_ID) {
      throw new Error("Google OAuth is not configured on the server. Please configure GOOGLE_CLIENT_ID.");
    }

    try {
      const ticket = await client.verifyIdToken({
        idToken: data.credential,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      email = payload.email;
      name = payload.name;
      picture = payload.picture;
      sub = payload.sub;
      role = data.role;
    } catch (error) {
      console.error('Google token verification error:', error);
      throw new Error("Invalid Google credential token");
    }
  } else if (data.googleId && data.email) {
    // Accept decoded payload from frontend (already decoded JWT)
    // Frontend already verified the token using Google's SDK
    email = data.email;
    name = data.name || email.split('@')[0];
    picture = data.picture || '';
    sub = data.googleId;
    role = data.role; // Can be undefined for login
  } else {
    throw new Error("Invalid Google authentication data. Missing googleId or email.");
  }

  if (!email) {
    throw new Error("Email is required for Google authentication");
  }

  // Find existing user
  let user = await User.findOne({ email });

  // If user exists (LOGIN scenario)
  if (user) {
    // If user registered with password, allow Google login but link accounts
    if (user.password && !user.googleId) {
      // Link Google account to existing password account
      user.googleId = sub;
      if (picture && !user.avatar) {
        user.avatar = picture;
      }
      await user.save();
    } else if (!user.googleId) {
      // Update googleId if missing
      user.googleId = sub;
      if (picture && !user.avatar) {
        user.avatar = picture;
      }
      await user.save();
    } else if (user.googleId !== sub) {
      // Google ID mismatch - security issue
      throw new Error("This email is associated with a different Google account");
    } else {
      // Update avatar if changed
      if (picture && user.avatar !== picture) {
        user.avatar = picture;
        await user.save();
      }
    }
  } 
  // New user (REGISTRATION scenario)
  else {
    // Registration requires role - if no role, it's a login attempt for non-existent user
    if (!isRegistration || !role) {
      throw new Error(
        "Account not found. Please register first using the registration form."
      );
    }

    // Regulator cannot self-register
    if (role === "regulator") {
      throw new Error(
        "Regulator accounts cannot be created via Google. Contact administrator."
      );
    }

    // Default to farmer if invalid role provided
    const userRole = ['farmer', 'vet', 'lab'].includes(role) ? role : 'farmer';

    // Create user without location (prevents GeoJSON errors)
    const newUserPayload = {
      name: name || email.split("@")[0],
      email,
      googleId: sub,
      avatar: picture || '',
      role: userRole,
      phone: "",
      password: undefined, // Google users don't need password
    };
    
    // Don't set location field - it will be set later when vet updates profile
    user = await User.create(newUserPayload);

    // Award 10 points for new farmer account creation via Google
    if (userRole === 'farmer') {
      try {
        await awardPoints(
          user._id,
          10,
          'bonus',
          'Welcome bonus - Account created',
          null,
          null
        );
      } catch (rewardError) {
        // Log error but don't fail registration
        console.error('Error awarding welcome points:', rewardError);
      }
    }
  }

  if (!user.isActive) {
    throw new Error("User account is deactivated");
  }

  // Generate JWT
  const token = generateToken(user._id);

  // Final response
  return {
    success: true,
    message: user.password ? LOGIN_SUCCESS : REGISTER_SUCCESS,
    data: {
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        avatar: user.avatar,
        state: user.state || undefined,
        district: user.district || undefined,
      },
      token,
    },
  };
};





/**
 * Change password
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  // Find user with password
  const user = await User.findById(userId).select('+password');

  if (!user) {
    throw new Error('User not found');
  }

  // Check if user has a password (Google users might not have one)
  if (!user.password) {
    throw new Error('Password change not available for Google-authenticated accounts');
  }

  // Verify current password
  if (!(await user.comparePassword(currentPassword))) {
    throw new Error('Current password is incorrect');
  }

  // Update password
  user.password = newPassword;
  await user.save();

  return {
    success: true,
    message: 'Password changed successfully',
  };
};

/**
 * Phone OTP storage (in-memory for development)
 * For production, use Redis with TTL
 */
const otpStorage = new Map();

/**
 * Send OTP to phone number
 */
const sendPhoneOTP = async (phoneNumber) => {
  // Validate phone number format
  if (!phoneNumber || !phoneNumber.startsWith('+91')) {
    throw new Error('Invalid phone number. Must start with +91');
  }

  // Generate 4-digit OTP (matching mobile app UI)
  const otp = Math.floor(1000 + Math.random() * 9000).toString();
  
  // Store OTP with expiration (5 minutes = 300 seconds)
  const expiresAt = Date.now() + 5 * 60 * 1000; // 5 minutes
  otpStorage.set(phoneNumber, {
    otp,
    expiresAt,
    attempts: 0, // Track verification attempts
  });

  // Send SMS using MSG91 OTP API or SMS API
  const { sendSMS } = require('../utils/sms');
  const message = `Your JEEVSARTHI verification code is: ${otp}. Valid for 5 minutes.`;
  
  // In development, always log to console (even if SMS fails)
  // This helps with testing when SMS service is not configured
  console.log(`📱 OTP for ${phoneNumber}: ${otp}`);
  console.log(`⏰ OTP expires in 5 minutes`);
  
  // Pass OTP directly to sendSMS - it will use MSG91 OTP API if available
  const smsResult = await sendSMS(phoneNumber, message, otp);
  
  if (smsResult.success) {
    console.log('✅ SMS sent successfully via', smsResult.provider || 'SMS service');
    if (smsResult.requestId) {
      console.log('📋 SMS Request ID:', smsResult.requestId);
    }
  } else {
    // If SMS fails, still allow testing (for development)
    console.error('❌ SMS sending failed:', smsResult.message);
    console.warn('⚠️  OTP is available in console above for testing');
    // OTP is already logged above in development mode
  }

  return {
    success: true,
    message: 'OTP sent successfully',
    data: {
      sessionId: `session_${Date.now()}`, // Optional session tracking
    },
  };
};

/**
 * Verify OTP and login/register user
 */
const verifyPhoneOTP = async (phoneNumber, otp) => {
  // Validate inputs
  if (!phoneNumber || !otp) {
    throw new Error('Phone number and OTP are required');
  }

  // Get stored OTP
  const storedData = otpStorage.get(phoneNumber);
  
  if (!storedData) {
    throw new Error('OTP not found. Please request a new OTP.');
  }

  // Check expiration
  if (Date.now() > storedData.expiresAt) {
    otpStorage.delete(phoneNumber);
    throw new Error('OTP has expired. Please request a new OTP.');
  }

  // Check attempts (prevent brute force)
  if (storedData.attempts >= 5) {
    otpStorage.delete(phoneNumber);
    throw new Error('Too many verification attempts. Please request a new OTP.');
  }

  // Increment attempts
  storedData.attempts += 1;

  // Verify OTP
  if (storedData.otp !== otp) {
    // Update storage with new attempt count
    otpStorage.set(phoneNumber, storedData);
    throw new Error('Invalid OTP. Please try again.');
  }

  // OTP verified - delete from storage
  otpStorage.delete(phoneNumber);

  // Find or create user by phone number
  let user = await User.findOne({ phone: phoneNumber });

  if (!user) {
    // Create new user with phone number
    // User will select role later in the app
    const userName = `User ${phoneNumber.slice(-4)}`; // Default name from last 4 digits
    const tempEmail = `${phoneNumber.replace(/[^0-9]/g, '')}@jeevsarthi.temp`; // Remove all non-digits
    
    // Check if temp email already exists (unlikely but possible)
    let existingUserWithEmail = await User.findOne({ email: tempEmail });
    if (existingUserWithEmail) {
      // If email exists, append timestamp
      const uniqueEmail = `${phoneNumber.replace(/[^0-9]/g, '')}_${Date.now()}@jeevsarthi.temp`;
      user = await User.create({
        name: userName,
        email: uniqueEmail,
        phone: phoneNumber,
        role: null, // Will be set in role selection
        password: undefined, // Phone auth users don't need password
      });
    } else {
      user = await User.create({
        name: userName,
        email: tempEmail,
        phone: phoneNumber,
        role: null, // Will be set in role selection
        password: undefined, // Phone auth users don't need password
      });
    }
  }

  if (!user.isActive) {
    throw new Error('User account is deactivated');
  }

  // Generate JWT token
  const token = generateToken(user._id);

  return {
    success: true,
    message: 'OTP verified successfully',
      data: {
        token,
        user: {
          id: user._id,
          name: user.name,
          email: user.email?.includes('@jeevsarthi.temp') ? undefined : user.email, // Hide temp emails
          phoneNumber: user.phone,
          role: user.role,
          avatar: user.avatar,
          state: user.state || undefined,
          district: user.district || undefined,
        },
      },
  };
};

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  googleAuth,
  changePassword,
  sendPhoneOTP,
  verifyPhoneOTP,
};

