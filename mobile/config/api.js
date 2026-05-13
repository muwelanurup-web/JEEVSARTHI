import axios from 'axios';
import { Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import Constants from 'expo-constants';

// API Base URL Configuration
// IMPORTANT: Update YOUR_COMPUTER_IP with your computer's IP address
// Find your IP: Windows: ipconfig | Linux/Mac: ifconfig
// Your computer IP should be: 192.168.0.105 (or check with ipconfig)

// ============================================
// CONFIGURATION: Set your computer's IP here
// ============================================
// To find your IP:
// Windows: Run "ipconfig" and look for IPv4 Address
// Mac/Linux: Run "ifconfig" or "ip addr show"
// 
// IMPORTANT:
// - Android Emulator: Will auto-detect and use 10.0.2.2
// - Physical Android Device: Uses YOUR_COMPUTER_IP below
// - iOS Simulator/Device: Uses YOUR_COMPUTER_IP below
// ============================================
const YOUR_COMPUTER_IP = '172.16.210.96'; // UPDATE THIS to your computer's IP

// Auto-detect if running on Android Emulator
const isAndroidEmulator = () => {
  if (Platform.OS !== 'android') return false;
  
  // Check if running on emulator
  // Emulator typically has specific device IDs or model names
  const deviceName = Constants.deviceName || '';
  const modelName = Constants.deviceModelName || '';
  
  // Common emulator indicators
  const emulatorIndicators = [
    'sdk',
    'emulator',
    'google_sdk',
    'Android SDK',
    'unknown',
  ];
  
  return emulatorIndicators.some(
    indicator => 
      deviceName.toLowerCase().includes(indicator.toLowerCase()) ||
      modelName.toLowerCase().includes(indicator.toLowerCase())
  );
};

const getApiUrl = () => {
  if (__DEV__) {
    if (Platform.OS === 'android') {
      // Auto-detect Android Emulator
      if (isAndroidEmulator()) {
        // Detected Android Emulator - using 10.0.2.2
        return 'http://10.0.2.2:5000/api';
      } else {
        // Detected Physical Android Device - using computer IP
      return `http://${YOUR_COMPUTER_IP}:5000/api`;
      }
    }
    
    // For iOS (simulator or physical device), use computer IP
    // iOS Simulator can use localhost, but physical device needs IP
    if (Platform.OS === 'ios') {
      // Check if it's a simulator (has specific device IDs)
      const isSimulator = Constants.isDevice === false;
      if (isSimulator) {
        // Detected iOS Simulator - using computer IP
        return `http://${YOUR_COMPUTER_IP}:5000/api`;
      } else {
        // Detected Physical iOS Device - using computer IP
        return `http://${YOUR_COMPUTER_IP}:5000/api`;
      }
    }
    
    return `http://${YOUR_COMPUTER_IP}:5000/api`;
  }
  return 'https://jeevsarthi-server.onrender.com/api';
};

const API_BASE_URL = getApiUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds for prescription creation (includes ML prediction time)
});

// Wrap GET requests to check cache before making actual request
const originalGet = api.get;
api.get = function(url, config = {}) {
  // Check cache first for GET requests (unless skipCache is set)
  if (!config.skipCache) {
    const cacheKey = `get:${url}`;
    const cached = responseCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
      // Return cached response immediately
      return Promise.resolve(cached.response);
    }
  }
  // Make actual request
  return originalGet.call(this, url, config);
};

// API configuration initialized

// Export helper function to test connection
export const testConnection = async () => {
  try {
    const response = await api.get('/health');
    // Connection test successful
    return { success: true, data: response.data };
  } catch (error) {
    // Connection test failed
    return { 
      success: false, 
      error: error.message,
      code: error.code,
      isNetworkError: !error.response
    };
  }
};

// Simple response cache to speed up repeated requests
const responseCache = new Map();
const CACHE_DURATION = 5000; // 5 second cache for faster repeated requests

// Request interceptor to add token
api.interceptors.request.use(
  async (config) => {
    try {
      const token = await SecureStore.getItemAsync('token');
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      // Silent error handling
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    // Cache successful GET responses
    if (response.config.method === 'get' || response.config.method === 'GET') {
      const cacheKey = `${response.config.method}:${response.config.url}`;
      responseCache.set(cacheKey, {
        response,
        timestamp: Date.now()
      });
    }
    return response;
  },
  async (error) => {
    // Check cache for GET requests that failed due to network
    if (error.config?.method === 'get' || error.config?.method === 'GET') {
      const cacheKey = `${error.config.method}:${error.config.url}`;
      const cached = responseCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_DURATION) {
        // Return cached response if available and recent
        return Promise.resolve(cached.response);
      }
    }
    
    // Suppress logging for expected 404/500 errors on missing endpoints
    const url = error.config?.url || '';
    const isExpectedError = 
      (error.response?.status === 404 || error.response?.status === 500) &&
      (url.includes('/vet/dashboard') || url.includes('/farmer/dashboard'));
    
    // Log error for debugging (except expected errors)
    if (!isExpectedError) {
    if (error.response) {
      // API Error Response logged
    } else if (error.request) {
      // API Network Error logged
    } else {
      // API Error logged
      }
    }
    
    if (error.response?.status === 401) {
      // Removed console.error for production performance
      // Don't clear token immediately for DID users - might need to re-authenticate differently
    }
    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: (data) => api.post('/auth/google', data),
  phoneLogin: (data) => api.post('/auth/phone-login', data),
  sendPhoneOTP: (data) => api.post('/auth/phone/send-otp', data),
  verifyPhoneOTP: (data) => api.post('/auth/phone/verify-otp', data),
  getMe: () => api.get('/auth/me'),
  changePassword: (data) => api.put('/auth/change-password', data),
  // DID Authentication APIs
  didSignup: (data) => api.post('/auth/did/signup', data),
  didGetChallenge: (data) => api.post('/auth/did/get-challenge', data),
  didVerifyLogin: (data) => api.post('/auth/did/verify-login', data),
  didLookupByMobile: (data) => api.post('/auth/did/lookup-by-mobile', data),
  didLookupByFarmerId: (data) => api.post('/auth/did/lookup-by-farmer-id', data),
  didUpdateRole: (data) => api.put('/auth/did/update-role', data),
};

// Recovery APIs
export const recoveryAPI = {
  // WhatsApp OTP Recovery
  requestOTP: (mobile) => api.post('/recovery/request-otp', { mobile }),
  verifyOTP: (mobile, otp) => api.post('/recovery/verify-otp', { mobile, otp }),
  // AES PIN-based Recovery
  requestEncryptedKey: (mobile) => api.post('/recovery/aes/request-key', { mobile }),
  verifyDecryptedKey: (mobile, did) => api.post('/recovery/aes/verify', { mobile, did }),
};

// Farmer APIs
export const farmerAPI = {
  registerAnimal: (data) => api.post('/farmer/animals', data),
  getAnimals: () => api.get('/farmer/animals'),
  updateAnimal: (id, data) => api.put(`/farmer/animals/${id}`, data),
  deleteAnimal: (id) => api.delete(`/farmer/animals/${id}`),
  getDashboard: () => api.get('/farmer/dashboard'),
  getAlerts: (filters) => api.get('/farmer/alerts', { params: filters }),
  markAlertAsRead: (id) => api.put(`/farmer/alerts/${id}/read`),
  deleteAlert: (id) => api.delete(`/farmer/alerts/${id}`),
  getProfile: () => api.get('/farmer/profile'),
  updateProfile: (data) => api.put('/farmer/profile', data),
  getMRLOverview: () => api.get('/farmer/mrl-overview'),
  getFarmerByAadhaar: (aadhaarNumber) => api.get(`/farmer/by-aadhaar/${aadhaarNumber}`),
  scanQRFromImage: (imageBase64) => api.post('/animal/scan/image', { image: imageBase64 }),
  getRewardPoints: () => api.get('/farmer/reward-points'),
  getRewardPointsHistory: (limit = 50, skip = 0) => api.get('/farmer/reward-points/history', { params: { limit, skip } }),
};

// Treatment APIs
export const treatmentAPI = {
  addTreatment: (data) => api.post('/treatments', data),
  getTreatments: (filters) => api.get('/treatments', { params: filters }),
  getTreatmentById: (id) => api.get(`/treatments/${id}`),
  updateTreatment: (id, data) => api.put(`/treatments/${id}`, data),
  deleteTreatment: (id) => api.delete(`/treatments/${id}`),
  searchDrugs: (query) => api.get('/treatments/drugs/search', { params: { q: query } }),
  verifyTreatment: (treatmentId) => api.get(`/admin/verify-treatment/${treatmentId}`),
};

// Vet APIs
export const vetAPI = {
  createOrUpdateProfile: (data) => {
    // Check if data is FormData
    if (data instanceof FormData) {
      return api.post('/vet/profile', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    }
    return api.post('/vet/profile', data);
  },
  getProfile: () => api.get('/vet/profile'),
  searchNearbyVets: (lat, lng, distance = 25000) =>
    api.get('/vet/nearby', { params: { lat, lng, distance } }),
  getAnimals: () => api.get('/vet/animals'),
  getDashboard: () => api.get('/vet/dashboard'),
  getJoinedFarmers: () => api.get('/vet/joined-farmers'),
  toggleAvailability: (isAvailable, latitude = null, longitude = null) =>
    api.patch('/vet/availability', { isAvailable, latitude, longitude }),
  orderLabTest: (data) => api.post('/vet/order-lab-test', data),
};

// Consultation APIs
export const consultationAPI = {
  findNearbyVets: (lat, lng, radius = 25000) =>
    api.get('/consultation/vets/nearby', { params: { lat, lng, radius } }),
  createConsultation: (data) => {
    // Check if data is FormData (React Native FormData has _parts property)
    if (data && (data._parts || data instanceof FormData)) {
      return api.post('/consultation/create', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    }
    return api.post('/consultation/create', data);
  },
  acceptConsultation: (id) => api.patch(`/consultation/accept/${id}`),
  getConsultation: (id) => api.get(`/consultation/${id}`),
  getFarmerConsultations: () => api.get('/consultation/farmer/list'),
  getVetConsultations: () => api.get('/consultation/vet/list'),
  getPendingConsultationsNearVet: (lat, lng, radius = 25000) =>
    api.get('/consultation/vet/pending', { params: { lat, lng, radius } }),
  updateConsultationStatus: (id, status) =>
    api.patch(`/consultation/${id}/status`, { status }),
  deleteConsultation: (id) => api.patch(`/consultation/${id}/status`, { status: 'closed' }),
  sendMessage: (consultationId, text, image = null, audio = null, audioDuration = null) =>
    api.post(`/consultation/${consultationId}/message`, { text, image, audio, audioDuration }),
  getMessages: (consultationId, limit = 50, skip = 0) =>
    api.get(`/consultation/${consultationId}/messages`, { params: { limit, skip } }),
  getAgoraToken: (consultationId) =>
    api.get(`/agora/token/consultation/${consultationId}`),
  // VideoSDK APIs
  createVideoSDKRoom: () => api.post('/videosdk/create-room'),
  createVideoSDKConsultationRoom: (consultationId) =>
    api.post(`/videosdk/create-room/consultation/${consultationId}`),
  validateVideoSDKRoom: (roomId) => api.get(`/videosdk/validate-room/${roomId}`),
};

// Animal APIs
export const animalAPI = {
  getAnimalByPashuAadhaarId: (pashuAadhaarId) => api.get(`/animals/${pashuAadhaarId}`),
  scanByTag: (tagId, token) => api.get('/animal/scan', { params: { tagId, token } }),
};

// Chat APIs
export const chatAPI = {
  sendMessage: (data) => api.post('/chat/gemini', data),
  clearChat: () => api.delete('/chat/clear'),
};

// Face Recognition APIs
export const faceAPI = {
  register: (image) => api.post('/face/register', { image }),
  login: (userId, phone, image) => api.post('/face/login', { userId, phone, image }),
};

// AI APIs
export const aiAPI = {
  // Farmer AI Features
  analyzeSymptoms: (data, imageFile = null) => {
    const formData = new FormData();
    formData.append('symptoms', data.symptoms);
    if (data.animalId) formData.append('animalId', data.animalId);
    if (data.language) formData.append('language', data.language);
    if (imageFile) {
      formData.append('image', {
        uri: imageFile.uri,
        type: imageFile.type || 'image/jpeg',
        name: imageFile.name || 'symptom-image.jpg',
      });
    }
    return api.post('/ai/symptom-checker', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  checkMedicine: (data) => api.post('/ai/medicine-check', data),
  analyzeHistory: (data) => api.post('/ai/analyze-history', data),
  analyzeImage: (data, imageFile) => {
    const formData = new FormData();
    if (data.symptoms) formData.append('symptoms', data.symptoms);
    if (data.animalId) formData.append('animalId', data.animalId);
    if (imageFile) {
      formData.append('image', {
        uri: imageFile.uri,
        type: imageFile.type || 'image/jpeg',
        name: imageFile.name || 'diagnosis-image.jpg',
      });
    }
    return api.post('/ai/image-diagnosis', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  
  // Veterinarian AI Features
  suggestPrescription: (data) => api.post('/ai/prescription-helper', data),
  generateTreatmentSummary: (data) => api.post('/ai/treatment-summary', data),
  getMRLInfo: (data) => api.post('/ai/mrl-info', data),
  generateConsultationSummary: (data) => api.post('/ai/consultation-summary', data),
  
  // Admin/Regulator AI Features
  detectAMUPatterns: (data) => api.post('/ai/amu-patterns', data),
  
  // System-wide AI Features
  generateDashboardInsights: (data) => api.post('/ai/dashboard-insights', data),
  autoFillForm: (data, imageFile = null) => {
    const formData = new FormData();
    formData.append('formType', data.formType || 'animal');
    if (data.existingData) formData.append('existingData', JSON.stringify(data.existingData));
    if (imageFile) {
      formData.append('image', {
        uri: imageFile.uri,
        type: imageFile.type || 'image/jpeg',
        name: imageFile.name || 'form-image.jpg',
      });
    }
    return api.post('/ai/auto-fill', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
  transcribeVoice: (data) => api.post('/ai/transcribe-voice', data),
};

// News APIs
export const newsAPI = {
  getAllNews: (params) => api.get('/news', { params }),
  getNewsById: (id) => api.get(`/news/${id}`),
  searchNews: (query, params) => api.get('/news/search', { params: { q: query, ...params } }),
  getAnnouncements: () => api.get('/news/announcements'),
};

// Prescription APIs
export const prescriptionAPI = {
  createPrescription: (data) => api.post('/prescription/create', data),
  getAnimalPrescriptions: (animalId) => api.get(`/prescription/animal/${animalId}`),
  getFarmerAllPrescriptions: () => api.get('/prescription/farmer/all'),
  getVetAllPrescriptions: () => api.get('/prescription/vet/all'),
  getPrescriptionById: (id) => api.get(`/prescription/${id}`),
  // Task APIs
  getAnimalTasks: (animalId) => api.get(`/prescription/tasks/animal/${animalId}`),
  markTaskComplete: (taskId, notes) => api.put(`/prescription/tasks/${taskId}/complete`, { notes }),
  markTaskIncomplete: (taskId) => api.put(`/prescription/tasks/${taskId}/uncomplete`),
  markFarmerDone: (id) => api.put(`/prescription/${id}/farmer-done`),
  createOrGetHealthCard: (animalId) => api.post(`/animal/${animalId}/health-card`),
};

// Chemist APIs
export const chemistAPI = {
  getDashboard: () => api.get('/chemist/dashboard'),
  getPendingPrescriptions: () => api.get('/chemist/pending-prescriptions'),
  getPrescriptionHistory: () => api.get('/chemist/prescriptions/history'),
  scanQR: (qrCode) => api.get(`/chemist/scan/${qrCode}`),
  markChemistDone: (id) => api.put(`/chemist/prescription/${id}/chemist-done`),
};

// Export API base URL for display purposes
export const getApiBaseUrl = () => API_BASE_URL;

export default api;
