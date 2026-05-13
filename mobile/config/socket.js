import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as SecureStore from 'expo-secure-store';

// Socket.IO client for React Native
// Note: For full WebRTC support, you may need react-native-webrtc
// which requires ejecting from Expo or using a development build

// IMPORTANT: Update this IP to match YOUR_COMPUTER_IP in api.js
// Both should use the same IP address for consistency
const YOUR_COMPUTER_IP = '10.185.179.163'; // UPDATE THIS to match api.js IP

const getSocketUrl = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      // Check if Android Emulator
      const deviceName = Constants.deviceName || '';
      const modelName = Constants.deviceModelName || '';
      const emulatorIndicators = ['sdk', 'emulator', 'google_sdk', 'Android SDK', 'unknown'];
      const isEmulator = emulatorIndicators.some(
        indicator => 
          deviceName.toLowerCase().includes(indicator.toLowerCase()) ||
          modelName.toLowerCase().includes(indicator.toLowerCase())
      );
      
      if (isEmulator) {
        return 'http://10.0.2.2:5000';
      } else {
        return `http://${YOUR_COMPUTER_IP}:5000`;
      }
    }
    
    // iOS
    return `http://${YOUR_COMPUTER_IP}:5000`;
  }
  return 'https://jeevsarthi-server.onrender.com';
};

// Socket.IO URL
export const SOCKET_URL = getSocketUrl();

// Helper to get auth token for socket connection
export const getSocketAuthToken = async () => {
  try {
    const token = await SecureStore.getItemAsync('token');
    return token;
  } catch (error) {
    console.error('Error getting socket auth token:', error);
    return null;
  }
};

export default {
  SOCKET_URL,
  getSocketAuthToken,
};

