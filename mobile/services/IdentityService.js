/**
 * IdentityService.js
 * 
 * DID (Decentralized Identity) Service
 * Handles private key generation, DID creation, and secure storage
 */

import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { encode, decode } from 'base64-arraybuffer';
import CryptoJS from 'crypto-js';

// For AES encryption, we'll use a hybrid approach:
// 1. Use expo-crypto for secure random bytes (IV generation)
// 2. Use CryptoJS for AES encryption/decryption (but with better error handling)
// 3. Fallback to pure JS implementation if CryptoJS fails

// Patch CryptoJS to avoid using Node.js crypto module
// CryptoJS tries to use Node.js crypto.randomBytes which doesn't exist in React Native
// We'll override it to use a React Native-compatible random generator
const originalRandom = CryptoJS.lib.WordArray.random;

// Create a synchronous random generator using Math.random
// Note: This is less secure than crypto.randomBytes, but works in React Native
// For better security, we generate IV explicitly using expo-crypto
CryptoJS.lib.WordArray.random = function(nBytes) {
  const words = [];
  for (let i = 0; i < nBytes; i += 4) {
    // Use Math.random as fallback (CryptoJS will only use this if we don't provide IV)
    // Since we always provide explicit IV in encryptPrivateKey, this should rarely be called
    const randomValue = Math.floor(Math.random() * 0x100000000);
    words.push(randomValue);
  }
  return CryptoJS.lib.WordArray.create(words, nBytes);
};

const PRIVATE_KEY_STORAGE_KEY = 'did_private_key';
const DID_STORAGE_KEY = 'did_identity';
const FARMER_ID_STORAGE_KEY = 'did_farmer_id';

/**
 * Generate a random 32-byte private key
 */
export const generatePrivateKey = async () => {
  try {
    // Generate 32 random bytes (256 bits)
    const randomBytes = await Crypto.getRandomBytesAsync(32);
    return randomBytes;
  } catch (error) {
    console.error('Error generating private key:', error);
    throw new Error('Failed to generate private key');
  }
};

/**
 * Generate DID from private key
 * DID format: did:farmapp:{first_20_chars_of_public_key_hash}
 */
export const generateDID = async (privateKey) => {
  try {
    // Convert private key to string for hashing
    const privateKeyString = Array.from(privateKey)
      .map(byte => String.fromCharCode(byte))
      .join('');
    
    // Generate public key hash (SHA-256)
    const publicKeyHash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      privateKeyString
    );
    
    // Create DID: did:farmapp:{first_20_chars}
    const did = `did:farmapp:${publicKeyHash.slice(0, 20)}`;
    
    return { did, publicKey: publicKeyHash };
  } catch (error) {
    console.error('Error generating DID:', error);
    throw new Error('Failed to generate DID');
  }
};

/**
 * Save private key and DID to secure storage
 */
export const saveIdentity = async (privateKey, did, farmerId = null) => {
  try {
    // Validate inputs
    if (!privateKey) {
      throw new Error('Private key is required');
    }
    if (!did || typeof did !== 'string') {
      throw new Error('DID must be a string');
    }
    
    // Convert private key to base64 string for storage
    let privateKeyBase64;
    
    if (privateKey instanceof Uint8Array) {
      // Convert Uint8Array to ArrayBuffer first
      const arrayBuffer = privateKey.buffer.slice(
        privateKey.byteOffset,
        privateKey.byteOffset + privateKey.byteLength
      );
      privateKeyBase64 = encode(arrayBuffer);
    } else if (typeof privateKey === 'string') {
      // Already a string, use as-is (should be base64)
      privateKeyBase64 = privateKey;
    } else {
      // Try to convert to string
      console.warn('⚠️ Private key is not Uint8Array or string, attempting conversion...');
      privateKeyBase64 = String(privateKey);
    }
    
    // Validate base64 string
    if (!privateKeyBase64 || typeof privateKeyBase64 !== 'string') {
      throw new Error('Failed to convert private key to string');
    }
    
    // Save to SecureStore (all values must be strings)
    await SecureStore.setItemAsync(PRIVATE_KEY_STORAGE_KEY, privateKeyBase64);
    await SecureStore.setItemAsync(DID_STORAGE_KEY, did);
    
    if (farmerId) {
      // Ensure farmerId is a string
      const farmerIdString = typeof farmerId === 'string' ? farmerId : String(farmerId);
      await SecureStore.setItemAsync(FARMER_ID_STORAGE_KEY, farmerIdString);
    }
    
    return { success: true };
  } catch (error) {
    console.error('Error saving identity:', error);
    console.error('  Private key type:', typeof privateKey);
    console.error('  Private key instanceof Uint8Array:', privateKey instanceof Uint8Array);
    throw new Error('Failed to save identity: ' + error.message);
  }
};

/**
 * Load private key from secure storage
 */
export const loadPrivateKey = async () => {
  try {
    const privateKeyBase64 = await SecureStore.getItemAsync(PRIVATE_KEY_STORAGE_KEY);
    
    if (!privateKeyBase64) {
      return null;
    }
    
    // Convert base64 string back to Uint8Array
    const arrayBuffer = decode(privateKeyBase64);
    return new Uint8Array(arrayBuffer);
  } catch (error) {
    console.error('Error loading private key:', error);
    return null;
  }
};

/**
 * Load DID from secure storage
 */
export const loadDID = async () => {
  try {
    const did = await SecureStore.getItemAsync(DID_STORAGE_KEY);
    return did;
  } catch (error) {
    console.error('Error loading DID:', error);
    return null;
  }
};

/**
 * Load farmer ID from secure storage
 */
export const loadFarmerId = async () => {
  try {
    const farmerId = await SecureStore.getItemAsync(FARMER_ID_STORAGE_KEY);
    return farmerId;
  } catch (error) {
    console.error('Error loading farmer ID:', error);
    return null;
  }
};

/**
 * Check if identity exists (has private key and DID)
 */
export const hasIdentity = async () => {
  try {
    const privateKey = await loadPrivateKey();
    const did = await loadDID();
    return privateKey !== null && did !== null;
  } catch (error) {
    console.error('Error checking identity:', error);
    return false;
  }
};

/**
 * Sign a challenge using private key
 * Returns SHA-256 hash of (challenge + private key)
 */
export const signChallenge = async (challenge, privateKey) => {
  try {
    // Convert private key to string
    const privateKeyString = Array.from(privateKey)
      .map(byte => String.fromCharCode(byte))
      .join('');
    
    // Create signature: SHA-256(challenge + private_key_string)
    const signature = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      challenge + privateKeyString
    );
    
    return signature;
  } catch (error) {
    console.error('Error signing challenge:', error);
    throw new Error('Failed to sign challenge');
  }
};

/**
 * Clear all identity data (logout)
 */
export const clearIdentity = async () => {
  try {
    await SecureStore.deleteItemAsync(PRIVATE_KEY_STORAGE_KEY);
    await SecureStore.deleteItemAsync(DID_STORAGE_KEY);
    await SecureStore.deleteItemAsync(FARMER_ID_STORAGE_KEY);
    return { success: true };
  } catch (error) {
    console.error('Error clearing identity:', error);
    throw new Error('Failed to clear identity');
  }
};

/**
 * Generate complete identity (private key + DID)
 * Used during signup
 */
export const generateIdentity = async () => {
  try {
    // Generate private key
    const privateKey = await generatePrivateKey();
    
    // Generate DID from private key (returns did and publicKey)
    const { did, publicKey } = await generateDID(privateKey);
    
    return {
      privateKey,
      did,
      publicKey,
    };
  } catch (error) {
    console.error('Error generating identity:', error);
    throw new Error('Failed to generate identity');
  }
};

/**
 * AES Encryption/Decryption for Private Key Backup
 */

/**
 * Generate encryption key from mobile + PIN
 * encryptionKey = SHA256(mobile + PIN)
 */
export const generateEncryptionKey = (mobile, pin) => {
  // Clean mobile: remove all non-digits (removes +, spaces, dashes, etc.)
  let cleanMobile = mobile.replace(/\D/g, '');
  
  // Normalize mobile to consistent 11-digit format (91XXXXXXXXXX)
  // This ensures encryption and decryption use the same key format
  if (cleanMobile.length === 10) {
    // 10-digit number: add 91 prefix
    cleanMobile = '91' + cleanMobile;
  } else if (cleanMobile.length === 11 && cleanMobile.startsWith('0')) {
    // 11-digit starting with 0: remove 0 and add 91
    cleanMobile = '91' + cleanMobile.substring(1);
  } else if (cleanMobile.length === 11 && cleanMobile.startsWith('91')) {
    // Already 11 digits starting with 91: keep as-is
    // This is the correct format
  } else if (cleanMobile.length === 12 && cleanMobile.startsWith('91')) {
    // 12 digits starting with 91 (91 + 10 digits): keep as-is
    // This is also correct for Indian numbers with country code
  } else if (cleanMobile.length > 12) {
    // More than 12 digits: take last 12 digits (should start with 91)
    cleanMobile = cleanMobile.slice(-12);
    // If it doesn't start with 91, try to fix it
    if (!cleanMobile.startsWith('91')) {
      // Take last 10 digits and add 91 prefix
      cleanMobile = '91' + cleanMobile.slice(-10);
    }
  } else if (cleanMobile.length < 10) {
    // Less than 10 digits: invalid, but try to proceed
    console.warn('⚠️ Mobile too short:', mobile, '→', cleanMobile);
    // Pad with 0s and add 91 (not ideal but prevents crash)
    cleanMobile = '91' + cleanMobile.padStart(10, '0');
  }
  
  // Final validation: must be 11 or 12 digits starting with 91
  // 11 digits = 91 + 9 digits (old format)
  // 12 digits = 91 + 10 digits (correct format for Indian numbers)
  if ((cleanMobile.length !== 11 && cleanMobile.length !== 12) || !cleanMobile.startsWith('91')) {
    console.error('❌ Mobile normalization failed:', mobile, '→', cleanMobile);
    // Fallback: try to fix it
    if (cleanMobile.length === 10) {
      cleanMobile = '91' + cleanMobile;
    } else if (cleanMobile.length > 12) {
      // Take last 10 digits and add 91 prefix
      cleanMobile = '91' + cleanMobile.slice(-10);
    } else if (cleanMobile.length === 11 && !cleanMobile.startsWith('91')) {
      // 11 digits but doesn't start with 91, add 91 prefix
      cleanMobile = '91' + cleanMobile;
    }
  }
  
  // Final check after fallback
  if ((cleanMobile.length !== 11 && cleanMobile.length !== 12) || !cleanMobile.startsWith('91')) {
    console.warn('⚠️ Mobile normalization warning (proceeding anyway):', mobile, '→', cleanMobile);
  }
  
  // Log for debugging (remove in production)
  console.log('🔑 Encryption Key Generation:');
  console.log('  Input mobile:', mobile);
  console.log('  Cleaned mobile:', cleanMobile);
  console.log('  PIN:', pin ? `"${pin}" (length: ${pin.length})` : 'MISSING');
  console.log('  Combined:', cleanMobile + pin);
  
  // Validate PIN
  if (!pin || typeof pin !== 'string') {
    console.error('❌ Invalid PIN:', pin, typeof pin);
    throw new Error('PIN is required and must be a string');
  }
  
  const combined = cleanMobile + pin;
  // Generate encryption key as hex string (64 chars = 32 bytes = 256 bits for AES-256)
  const encryptionKey = CryptoJS.SHA256(combined).toString();
  
  console.log('  Generated key (first 16 chars):', encryptionKey.substring(0, 16) + '...');
  
  return encryptionKey;
};

/**
 * Encrypt private key using AES-256
 * @param {Uint8Array} privateKey - Private key to encrypt
 * @param {string} mobile - User's mobile number
 * @param {string} pin - User's PIN (4-6 digits)
 * @returns {string} Encrypted private key (base64)
 */
export const encryptPrivateKey = async (privateKey, mobile, pin) => {
  try {
    console.log('🔒 Starting encryption (expo-crypto optimized)...');
    console.log('  Mobile input:', mobile);
    console.log('  PIN length:', pin?.length || 0);
    
    // Convert Uint8Array to base64 for easier handling
    const privateKeyBase64 = encode(privateKey.buffer.slice(
      privateKey.byteOffset,
      privateKey.byteOffset + privateKey.byteLength
    ));
    
    console.log('  Private key base64 length:', privateKeyBase64.length);
    
    // Generate encryption key (SHA256 hash of mobile + PIN) using CryptoJS
    const encryptionKey = generateEncryptionKey(mobile, pin);
    
    // Generate IV using expo-crypto (secure random bytes)
    const ivBytes = await Crypto.getRandomBytesAsync(16);
    
    // Convert IV bytes to base64 for storage
    const ivBase64 = encode(ivBytes.buffer);
    
    // Convert encryption key (hex string) to bytes for AES
    // encryptionKey is 64 hex chars = 32 bytes
    const keyHexPairs = encryptionKey.match(/.{1,2}/g);
    if (!keyHexPairs || keyHexPairs.length !== 32) {
      throw new Error('Invalid encryption key format');
    }
    const keyBytes = new Uint8Array(keyHexPairs.map(byte => parseInt(byte, 16)));
    
    // Validate key bytes
    if (!keyBytes || keyBytes.length !== 32) {
      throw new Error('Invalid key bytes length');
    }
    
    // Use CryptoJS for AES encryption
    // Convert bytes to WordArray for CryptoJS
    // CryptoJS.lib.WordArray.create expects an array of numbers
    const keyArray = Array.from(keyBytes);
    const key = CryptoJS.lib.WordArray.create(keyArray);
    
    // Validate key WordArray
    if (!key || !key.words || key.words.length === 0) {
      throw new Error('Failed to create key WordArray');
    }
    
    // Convert IV bytes to WordArray
    // ivBytes is Uint8Array from expo-crypto
    if (!ivBytes || ivBytes.length !== 16) {
      throw new Error('Invalid IV bytes');
    }
    // Convert to regular array for CryptoJS
    const ivArray = Array.from(ivBytes);
    const iv = CryptoJS.lib.WordArray.create(ivArray);
    
    // Validate IV WordArray
    if (!iv || !iv.words || iv.words.length === 0) {
      throw new Error('Failed to create IV WordArray');
    }
    
    // Encrypt using AES-256-CBC
    const encrypted = CryptoJS.AES.encrypt(privateKeyBase64, key, {
      iv: iv,
      mode: CryptoJS.mode.CBC,
      padding: CryptoJS.pad.Pkcs7,
    });
    
    // Prepend IV to encrypted data for decryption
    // Format: IV (base64) + ":" + EncryptedData (base64)
    const encryptedString = ivBase64 + ':' + encrypted.toString();
    
    console.log('✅ Encryption successful');
    console.log('  Encrypted length:', encryptedString.length);
    console.log('  Format: IV:EncryptedData');
    
    return encryptedString;
  } catch (error) {
    console.error('❌ Error encrypting private key:', error);
    console.error('  Error details:', error.message, error.stack?.substring(0, 200));
    throw new Error('Failed to encrypt private key');
  }
};

/**
 * Decrypt private key using AES-256
 * @param {string} encryptedPrivateKey - Encrypted private key (base64)
 * @param {string} mobile - User's mobile number
 * @param {string} pin - User's PIN
 * @returns {Uint8Array} Decrypted private key
 */
export const decryptPrivateKey = async (encryptedPrivateKey, mobile, pin) => {
  try {
    console.log('🔓 Starting decryption (using expo-crypto optimized method)...');
    console.log('  Mobile input:', mobile);
    console.log('  PIN:', pin ? `"${pin}" (length: ${pin.length})` : 'MISSING');
    console.log('  Encrypted key length:', encryptedPrivateKey?.length || 0);
    
    if (!encryptedPrivateKey || !mobile || !pin) {
      console.error('❌ Missing parameters');
      throw new Error('Missing required parameters for decryption');
    }
    
    // Validate PIN format
    if (typeof pin !== 'string') {
      throw new Error('PIN must be a string');
    }
    
    // Trim PIN to remove any spaces
    const trimmedPin = pin.trim();
    if (trimmedPin.length < 4 || trimmedPin.length > 6) {
      throw new Error('PIN must be 4-6 digits');
    }
    
    // Generate decryption key (same as encryption key)
    const decryptionKey = generateEncryptionKey(mobile, trimmedPin);
    
    // Check if encrypted data is in new format (IV:EncryptedData) or old format (CryptoJS format)
    let ivBase64, encryptedData;
    if (encryptedPrivateKey.includes(':')) {
      // New format: IV:EncryptedData
      [ivBase64, encryptedData] = encryptedPrivateKey.split(':');
      console.log('  Using new format (IV:EncryptedData)');
    } else {
      // Old format: Try CryptoJS format (backward compatibility)
      console.log('  Using old format (CryptoJS), attempting decryption...');
      encryptedData = encryptedPrivateKey;
      // For old format, CryptoJS will extract IV automatically
      // But this might fail, so we'll handle it
    }
    
    // Convert decryption key (hex string) to bytes
    const keyHexPairs = decryptionKey.match(/.{1,2}/g);
    if (!keyHexPairs || keyHexPairs.length !== 32) {
      throw new Error('Invalid decryption key format');
    }
    const keyBytes = new Uint8Array(keyHexPairs.map(byte => parseInt(byte, 16)));
    
    // Convert to array for CryptoJS (WordArray.create expects array, not Uint8Array)
    const keyArray = Array.from(keyBytes);
    const key = CryptoJS.lib.WordArray.create(keyArray);
    
    // Validate key WordArray
    if (!key || !key.words || key.words.length === 0) {
      throw new Error('Failed to create key WordArray');
    }
    
    let decrypted;
    if (ivBase64) {
      // New format: Extract IV and use it
      console.log('  Extracting IV from base64...');
      const ivArrayBuffer = decode(ivBase64);
      const ivBytes = new Uint8Array(ivArrayBuffer);
      
      // Validate IV length
      if (ivBytes.length !== 16) {
        console.error('❌ Invalid IV length:', ivBytes.length, 'expected 16');
        throw new Error('Invalid IV format');
      }
      
      // Convert to array for CryptoJS
      const ivArray = Array.from(ivBytes);
      const iv = CryptoJS.lib.WordArray.create(ivArray);
      
      // Validate IV WordArray
      if (!iv || !iv.words || iv.words.length === 0) {
        throw new Error('Failed to create IV WordArray');
      }
      
      console.log('  Decrypting with explicit IV...');
      decrypted = CryptoJS.AES.decrypt(encryptedData, key, {
        iv: iv,
        mode: CryptoJS.mode.CBC,
        padding: CryptoJS.pad.Pkcs7,
      });
    } else {
      // Old format: Let CryptoJS extract IV automatically
      console.log('  Decrypting with auto IV extraction...');
      decrypted = CryptoJS.AES.decrypt(encryptedData, key);
    }
    
    // Check if decryption was successful
    if (!decrypted || !decrypted.sigBytes || decrypted.sigBytes === 0) {
      console.error('❌ Decryption returned empty result');
      console.error('  sigBytes:', decrypted?.sigBytes || 0);
      throw new Error('Decryption failed. Invalid PIN or corrupted data.');
    }
    
    console.log('  Decryption result sigBytes:', decrypted.sigBytes);
    
    // Convert to base64 string (original format used during encryption)
    const privateKeyBase64 = decrypted.toString(CryptoJS.enc.Utf8);
    
    console.log('  Decrypted base64 length:', privateKeyBase64?.length || 0);
    
    if (!privateKeyBase64 || privateKeyBase64.length === 0) {
      console.error('❌ Decrypted base64 is empty');
      throw new Error('Decryption failed. Invalid PIN or corrupted data.');
    }
    
    // Convert base64 string back to Uint8Array
    const arrayBuffer = decode(privateKeyBase64);
    const privateKeyBytes = new Uint8Array(arrayBuffer);
    
    // Validate length (should be 32 bytes = 256 bits)
    if (privateKeyBytes.length !== 32) {
      console.error('❌ Decrypted data length mismatch. Expected 32, got:', privateKeyBytes.length);
      throw new Error('Decrypted data length mismatch. Invalid PIN.');
    }
    
    console.log('✅ Decryption successful');
    return privateKeyBytes;
  } catch (error) {
    console.error('❌ Error decrypting private key:', error);
    if (error.message.includes('Invalid PIN') || error.message.includes('Decryption failed')) {
      throw error;
    }
    throw new Error('Decryption failed. Please check your PIN.');
  }
};

