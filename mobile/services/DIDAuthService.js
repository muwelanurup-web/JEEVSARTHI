/**
 * DIDAuthService.js
 * 
 * DID Authentication Service
 * Handles DID-based authentication flow (signup, login, auto-login)
 */

import { authAPI } from '../config/api';
import * as IdentityService from './IdentityService';

/**
 * Signup with DID
 * 1. Generate private key and DID
 * 2. Save to secure storage
 * 3. Register with backend
 * 4. Auto-login after signup
 */
export const signupWithDID = async (userData) => {
  try {
    const { name, village, mobile, pin } = userData;
    
    // Validate inputs
    if (!name || !village || !mobile) {
      throw new Error('Name, village, and mobile are required');
    }
    
    // PIN is required for AES backup
    if (!pin || pin.length < 4 || pin.length > 6) {
      throw new Error('PIN is required (4-6 digits) for account recovery');
    }
    
    // Step 1: Generate identity (private key + DID)
    console.log('🔐 Generating identity...');
    const { privateKey, did, publicKey } = await IdentityService.generateIdentity();
    
    // Step 2: Encrypt private key for backup (AES-256)
    console.log('🔒 Encrypting private key for backup...');
    const encryptedPrivateKey = await IdentityService.encryptPrivateKey(privateKey, mobile, pin);
    
    // Step 3: Save identity to secure storage
    console.log('💾 Saving identity to secure storage...');
    await IdentityService.saveIdentity(privateKey, did);
    
    // Step 4: Register with backend (include encrypted private key)
    console.log('📡 Registering with backend...');
    const response = await authAPI.didSignup({
      name,
      village,
      mobile,
      did,
      encryptedPrivateKey,
      publicKey,
    });
    
    const { data } = response.data;
    
    if (!data || !data.farmerId) {
      throw new Error('Invalid response from server');
    }
    
    // Step 4: Save farmer ID
    await IdentityService.saveIdentity(privateKey, did, data.farmerId);
    
    // Step 5: Don't auto-login - user needs to select role first
    // Return success with farmerId and DID, but no token/user yet
    return {
      success: true,
      did,
      farmerId: data.farmerId,
      // No token/user yet - will be set after role selection
    };
  } catch (error) {
    console.error('DID signup error:', error);
    
    // Clear identity if signup failed
    try {
      await IdentityService.clearIdentity();
    } catch (clearError) {
      console.error('Error clearing identity:', clearError);
    }
    
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Signup failed',
    };
  }
};

/**
 * Login with DID
 * 1. Get challenge from backend
 * 2. Sign challenge with private key
 * 3. Verify signature with backend
 * 4. Get JWT token
 */
export const loginWithDID = async (did = null) => {
  try {
    // If DID not provided, load from storage
    if (!did) {
      did = await IdentityService.loadDID();
      if (!did) {
        throw new Error('No DID found. Please signup first.');
      }
    }
    
    // Load private key
    const privateKey = await IdentityService.loadPrivateKey();
    if (!privateKey) {
      throw new Error('No private key found. Please signup first.');
    }
    
    // Step 1: Get challenge from backend
    console.log('📡 Requesting challenge from backend...');
    let challengeResponse;
    try {
      challengeResponse = await authAPI.didGetChallenge({ did });
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        throw new Error('Cannot connect to server. Please make sure the backend server is running on port 5000.');
      }
      throw error;
    }
    const { challenge } = challengeResponse.data.data;
    
    if (!challenge) {
      throw new Error('No challenge received from server');
    }
    
    // Step 2: Sign challenge with private key
    console.log('✍️ Signing challenge...');
    const signature = await IdentityService.signChallenge(challenge, privateKey);
    
    // Step 3: Verify signature with backend
    console.log('🔍 Verifying signature...');
    let verifyResponse;
    try {
      verifyResponse = await authAPI.didVerifyLogin({
        did,
        signature,
      });
    } catch (error) {
      if (error.code === 'ERR_NETWORK' || error.message === 'Network Error') {
        throw new Error('Cannot connect to server. Please make sure the backend server is running on port 5000.');
      }
      throw error;
    }
    
    const { data } = verifyResponse.data;
    
    if (!data || !data.token || !data.user) {
      throw new Error('Invalid response from server');
    }
    
    // Step 4: Save farmer ID if provided
    // Ensure farmerId is a string before saving
    if (data.farmerId) {
      const farmerIdString = typeof data.farmerId === 'string' 
        ? data.farmerId 
        : String(data.farmerId);
      await IdentityService.saveIdentity(privateKey, did, farmerIdString);
    }
    
    return {
      success: true,
      user: data.user,
      token: data.token,
      did,
    };
  } catch (error) {
    console.error('DID login error:', error);
    
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Login failed',
    };
  }
};

/**
 * Auto-login if identity exists
 * Checks for stored identity and attempts login
 */
export const autoLoginWithDID = async () => {
  try {
    // Check if identity exists
    const hasIdentity = await IdentityService.hasIdentity();
    
    if (!hasIdentity) {
      return {
        success: false,
        error: 'No identity found',
        shouldSignup: true,
      };
    }
    
    // Attempt login
    return await loginWithDID();
  } catch (error) {
    console.error('Auto-login error:', error);
    return {
      success: false,
      error: error.message || 'Auto-login failed',
      shouldSignup: false,
    };
  }
};

/**
 * Login by Farmer ID
 * Backend will find DID by Farmer ID
 * Then we use stored private key to login
 */
export const loginByFarmerId = async (farmerId) => {
  try {
    if (!farmerId) {
      throw new Error('Farmer ID is required');
    }
    
    // Normalize farmerId
    const normalizedFarmerId = farmerId.trim().toUpperCase();
    console.log('📡 Looking up DID by Farmer ID:', normalizedFarmerId);
    
    // Step 1: Get DID from backend by Farmer ID
    const lookupResponse = await authAPI.didLookupByFarmerId({ farmerId: normalizedFarmerId });
    const { did: backendDID } = lookupResponse.data.data;
    
    if (!backendDID) {
      throw new Error('No account found with this Farmer ID');
    }
    
    console.log('✅ Found DID from backend:', backendDID);
    
    // Step 2: Check if we have a private key stored
    const privateKey = await IdentityService.loadPrivateKey();
    
    if (!privateKey) {
      throw new Error('No private key found on device. If you signed up on this device, please try restarting the app. Otherwise, you may need to signup again.');
    }
    
    console.log('✅ Private key found on device');
    
    // Step 3: Generate DID from stored private key to verify it matches
    const generatedDIDResult = await IdentityService.generateDID(privateKey);
    const generatedDID = generatedDIDResult.did; // Extract DID from object
    
    console.log('🔍 Comparing DIDs (Farmer ID login):');
    console.log('  - Generated from private key:', generatedDID);
    console.log('  - From backend:', backendDID);
    
    if (generatedDID !== backendDID) {
      console.error('❌ DID mismatch! Private key does not match backend DID.');
      throw new Error('Private key does not match the account. This device may have a different identity. If you signed up on this device, please try signing up again.');
    }
    
    console.log('✅ Private key matches backend DID');
    
    // Step 4: Save the DID if not already saved (for future auto-login)
    const storedDID = await IdentityService.loadDID();
    if (!storedDID || storedDID !== backendDID) {
      console.log('💾 Saving DID to storage...');
      await IdentityService.saveIdentity(privateKey, backendDID);
    }
    
    // Step 5: Use the DID to login (private key is already available)
    return await loginWithDID(backendDID);
  } catch (error) {
    console.error('Login by Farmer ID error:', error);
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Login failed',
    };
  }
};

/**
 * Login by mobile number (for identification)
 * Backend will find DID by mobile number
 * Then we use stored private key to login
 */
export const loginByMobile = async (mobile) => {
  try {
    if (!mobile) {
      throw new Error('Mobile number is required');
    }
    
    // Step 1: Get DID from backend by mobile number
    console.log('📡 Looking up DID by mobile number...');
    const lookupResponse = await authAPI.didLookupByMobile({ mobile });
    const { did: backendDID } = lookupResponse.data.data;
    
    if (!backendDID) {
      throw new Error('No account found with this mobile number');
    }
    
    console.log('✅ Found DID from backend:', backendDID);
    
    // Step 2: Check if we have a private key stored
    const privateKey = await IdentityService.loadPrivateKey();
    
    if (!privateKey) {
      throw new Error('No private key found on device. If you signed up on this device, please try restarting the app. Otherwise, you may need to signup again.');
    }
    
    console.log('✅ Private key found on device');
    
    // Step 3: Generate DID from stored private key to verify it matches
    const generatedDIDResult = await IdentityService.generateDID(privateKey);
    const generatedDID = generatedDIDResult.did; // Extract DID from object
    
    console.log('🔍 Comparing DIDs (Mobile login):');
    console.log('  - Generated from private key:', generatedDID);
    console.log('  - From backend:', backendDID);
    
    if (generatedDID !== backendDID) {
      console.error('❌ DID mismatch! Private key does not match backend DID.');
      throw new Error('Private key does not match the account. This device may have a different identity. If you signed up on this device, please try signing up again.');
    }
    
    console.log('✅ Private key matches backend DID');
    
    // Step 4: Save the DID if not already saved (for future auto-login)
    const storedDID = await IdentityService.loadDID();
    if (!storedDID || storedDID !== backendDID) {
      console.log('💾 Saving DID to storage...');
      await IdentityService.saveIdentity(privateKey, backendDID);
    }
    
    // Step 5: Use the DID to login (private key is already available)
    return await loginWithDID(backendDID);
  } catch (error) {
    console.error('Login by mobile error:', error);
    return {
      success: false,
      error: error.response?.data?.message || error.message || 'Login failed',
    };
  }
};

