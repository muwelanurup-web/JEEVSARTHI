import axios from 'axios';

// Use proxy in development - Vite proxy handles both localhost and network IP
const getApiUrl = () => {
  // In development, always use proxy - Vite will handle routing to backend
  // This works for both localhost and network IP access
  if (import.meta.env.DEV) {
    // Force use of proxy in development, ignore VITE_API_URL to avoid connection issues
    return '/api';
  }
  
  // In production, use VITE_API_URL if set, otherwise fallback to localhost
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }
  
  return 'http://localhost:5000/api';
};

const API_URL = getApiUrl();

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000, // 30 seconds timeout
});

// Request interceptor to add token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Handle network errors
    if (!error.response) {
      // Network error - server is not reachable
      const networkError = new Error(
        error.code === 'ECONNABORTED'
          ? 'Request timeout. Please check your internet connection.'
          : 'Network error. Please ensure the server is running and accessible.'
      );
      networkError.isNetworkError = true;
      networkError.originalError = error;
      return Promise.reject(networkError);
    }

    // Handle HTTP errors
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Only redirect if not already on login/register page
      if (!window.location.pathname.includes('/login') && !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }

    return Promise.reject(error);
  }
);

// Auth APIs
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  googleAuth: (data) => api.post('/auth/google', data),
  getMe: () => api.get('/auth/me'),
};

// Farmer APIs
export const farmerAPI = {
  registerAnimal: (data) => api.post('/farmer/animals', data),
  getAnimals: () => api.get('/farmer/animals'),
  deleteAnimal: (id) => api.delete(`/farmer/animals/${id}`),
  getDashboard: () => api.get('/farmer/dashboard'),
  getAlerts: (filters) => api.get('/farmer/alerts', { params: filters }),
  markAlertAsRead: (id) => api.put(`/farmer/alerts/${id}/read`),
  getProfile: () => api.get('/farmer/profile'),
  updateProfile: (data) => api.put('/farmer/profile', data),
  getMRLOverview: () => api.get('/farmer/mrl-overview'),
  getFarmerByAadhaar: (aadhaarNumber) => api.get(`/farmer/by-aadhaar/${aadhaarNumber}`),
  getFarmerByAadhaarOrMobile: (aadhaarOrMobile) => api.get(`/farmer/by-aadhaar-or-mobile/${aadhaarOrMobile}`),
};

// Treatment APIs
export const treatmentAPI = {
  addTreatment: (data) => api.post('/treatments', data),
  getTreatments: (filters) => api.get('/treatments', { params: filters }),
  searchDrugs: (query) => api.get('/treatments/drugs/search', { params: { q: query } }),
  getDrugByName: (drugName) => api.get(`/treatments/drugs/${drugName}`),
};

// Lab APIs
export const labAPI = {
  uploadTestResult: (data) => api.post('/lab/tests', data), // For MRL tests
  uploadLabReport: (data) => {
    // Handle FormData
    if (data instanceof FormData) {
      return api.post('/lab/reports', data, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
    }
    return api.post('/lab/reports', data);
  },
  getLabTests: (filters) => api.get('/lab/tests', { params: filters }),
  getDashboard: () => api.get('/lab/dashboard'),
  orderTest: (data) => api.post('/vet/order-lab-test', data),
  updateTestStatus: (testId, status) => api.patch(`/lab/tests/${testId}/status`, { status }),
  getTestDetails: (testId) => api.get(`/lab/tests/${testId}`),
};

// New Lab Test System APIs
export const labTestAPI = {
  // Vet orders a test
  createLabTest: (data) => api.post('/lab-tests', data),
  // Get lab tests with filters
  getLabTests: (filters) => api.get('/lab-tests', { params: filters }),
  // Get single test by ID
  getLabTestById: (id) => api.get(`/lab-tests/${id}`),
  // Lab tech submits result
  updateTestResult: (id, data) => api.put(`/lab-tests/${id}/result`, data),
  // Cancel test
  cancelTest: (id) => api.patch(`/lab-tests/${id}/cancel`),
};

// MRL APIs
export const mrlAPI = {
  // Admin dashboard
  getMRLDashboard: () => api.get('/mrl/dashboard'),
  // Get all MRL data
  getMRLData: () => api.get('/mrl/data'),
  // Create MRL data (admin only)
  createMRLData: (data) => api.post('/mrl/data', data),
  // Check MRL compliance
  checkMRL: (params) => api.get('/mrl/check', { params }),
};

// Regulator APIs
export const regulatorAPI = {
  getDashboard: () => api.get('/regulator/dashboard'),
  getRegionStats: () => api.get('/regulator/regions'),
};

// Blockchain verification
export const verifyHash = (hash) => api.get(`/verify/${hash}`);

// Public animal API (for QR scanning)
export const animalAPI = {
  getAnimalByPashuAadhaarId: (pashuAadhaarId) => api.get(`/animals/${pashuAadhaarId}`),
  scanByTag: (tagId, token) => api.get('/animal/scan', { params: { tagId, token } }),
  logScanEvent: (data) => api.post('/animal/scan/log', data),
};

// Vet APIs
export const vetAPI = {
  createOrUpdateProfile: (data) => {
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
  searchNearbyVets: (lat, lng, distance = 25000, filters = {}) =>
    api.get('/vet/nearby', {
      params: { lat, lng, distance, ...filters },
    }),
  getPublicProfile: (vetId) => api.get(`/vet/${vetId}/public`),
  getAnimals: (params) => api.get('/vet/animals', { params }),
};

// Consultation APIs
export const consultationAPI = {
  findNearbyVets: (lat, lng, radius = 25000) =>
    api.get(`/consultation/vets/nearby`, { params: { lat, lng, radius } }),
  createConsultation: (data) => api.post('/consultation/create', data),
  acceptConsultation: (id) => api.patch(`/consultation/accept/${id}`),
  getConsultation: (id) => api.get(`/consultation/${id}`),
  getFarmerConsultations: () => api.get('/consultation/farmer/list'),
  getVetConsultations: () => api.get('/consultation/vet/list'),
  updateConsultationStatus: (id, status) =>
    api.patch(`/consultation/${id}/status`, { status }),
};

// Admin APIs
export const adminAPI = {
  // Super Admin
  getSuperAdminDashboard: (dateRange) => api.get('/admin/super-admin/dashboard', { params: { dateRange } }),
  createStateAdmin: (data) => api.post('/admin/super-admin/create-state-admin', data),
  getStateAdmins: (filters) => api.get('/admin/super-admin/state-admins', { params: filters }),
  updateStateAdmin: (id, data) => api.put(`/admin/super-admin/state-admins/${id}`, data),
  deleteStateAdmin: (id) => api.delete(`/admin/super-admin/state-admins/${id}`),
  getNationalAnalytics: () => api.get('/admin/super-admin/national-analytics'),
  getLiveAMUMonitoring: (scope) => api.get('/admin/super-admin/live-amu-monitoring', { params: { scope } }),
  getMRLComplianceOverview: (filters) => api.get('/admin/super-admin/mrl-compliance', { params: filters }),
  getTrendsAndReports: (filters) => api.get('/admin/super-admin/trends-reports', { params: filters }),
  getDistrictWiseAMU: (dateRange) => api.get('/admin/super-admin/district-wise-amu', { params: { dateRange } }),
  generateCustomReport: (data) => api.post('/admin/super-admin/generate-custom-report', data),
  exportReport: (data) => {
    if (data.format === 'CSV') {
      return api.post('/admin/super-admin/export-report', data, {
        responseType: 'text',
      });
    }
    return api.post('/admin/super-admin/export-report', data);
  },
  scheduleEmailReport: (data) => api.post('/admin/super-admin/schedule-email-report', data),
  generateShareableLink: (data) => api.post('/admin/super-admin/generate-shareable-link', data),
  
  // State Admin
  getStateAdminDashboard: (dateRange) => api.get('/admin/state-admin/dashboard', { params: { dateRange } }),
  createDistrictAdmin: (data) => api.post('/admin/state-admin/create-district-admin', data),
  getDistrictAdmins: (filters) => api.get('/admin/state-admin/district-admins', { params: filters }),
  updateDistrictAdmin: (id, data) => api.put(`/admin/state-admin/district-admins/${id}`, data),
  deleteDistrictAdmin: (id) => api.delete(`/admin/state-admin/district-admins/${id}`),
  getStateAnalytics: (params) => api.get('/admin/state-admin/analytics', { params }),
  getStateDistrictWiseAMU: (dateRange) => api.get('/admin/state-admin/district-wise-amu', { params: { dateRange } }),
  getStateDistrictWiseMRL: (dateRange) => api.get('/admin/state-admin/district-wise-mrl', { params: { dateRange } }),
  
  // District Admin
  getDistrictAdminDashboard: () => api.get('/admin/district-admin/dashboard'),
  getDistrictAnalytics: (params) => api.get('/admin/district-admin/analytics', { params }),
  getTreatmentLogs: (filters) => api.get('/admin/district-admin/treatment-logs', { params: filters }),
  
  // Shared Admin Routes
  getFarmsList: (filters) => api.get('/admin/farms', { params: filters }),
  getFarmAnimals: (farmerId) => api.get(`/admin/farms/${farmerId}/animals`),
  blockUnblockFarm: (farmerId, isBlocked) => api.patch(`/admin/farms/${farmerId}/block`, { isBlocked }),
  getVeterinariansList: (filters) => api.get('/admin/veterinarians', { params: filters }),
  getVeterinarianMetrics: (vetId, filters) => api.get(`/admin/veterinarians/${vetId}/metrics`, { params: filters }),
  blockUnblockVet: (vetId, isBlocked) => api.patch(`/admin/veterinarians/${vetId}/block`, { isBlocked }),
  getVeterinarianAlerts: (filters) => api.get('/admin/veterinarians/alerts', { params: filters }),
  getVeterinarianAIInsights: (filters) => api.get('/admin/veterinarians/ai-insights', { params: filters }),
  getAllVeterinarianPrescriptions: (filters) => api.get('/admin/veterinarians/prescriptions', { params: filters }),
  getLabsList: (filters) => api.get('/admin/labs', { params: filters }),
  getAIAlerts: (filters) => api.get('/admin/alerts', { params: filters }),
  getBlockchainLogs: (filters) => api.get('/admin/blockchain-logs', { params: filters }),
  getBlockchainStats: () => api.get('/admin/blockchain-stats'),
  getTamperingAlerts: (filters) => api.get('/admin/blockchain-tampering-alerts', { params: filters }),
  getChainIntegrityTimeline: (limit) => api.get('/admin/blockchain-chain-integrity', { params: { limit } }),
  getDistrictWiseIntegrity: () => api.get('/admin/blockchain-district-integrity'),
  verifyTreatmentRecord: (treatmentId) => api.get(`/admin/verify-treatment/${treatmentId}`),
  verifyRecord: (identifier) => api.get(`/admin/verify-record/${identifier}`),
  
  // AI Dashboard Insights
  getAIDashboardInsights: (data) => api.post('/ai/dashboard-insights', data),
  
  // News Management
  getAllNewsAdmin: (params) => api.get('/news', { params }), // Get all news (including drafts)
  getNewsById: (id) => api.get(`/news/${id}`),
  createNews: (formData) => api.post('/admin/news', formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  updateNews: (id, formData) => api.put(`/admin/news/${id}`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  }),
  deleteNews: (id) => api.delete(`/admin/news/${id}`),
};

// News APIs (Public)
export const newsAPI = {
  getAllNews: (params) => api.get('/news', { params }),
  getNewsById: (id) => api.get(`/news/${id}`),
  searchNews: (query, params) => api.get('/news/search', { params: { q: query, ...params } }),
};

// Retailer APIs
export const retailerAPI = {
  getDashboard: () => api.get('/retailer/dashboard'),
  searchFarmer: (searchTerm) => api.get(`/retailer/search-farmer/${encodeURIComponent(searchTerm)}`),
  createFeedSale: (data) => api.post('/retailer/feed-sales', data),
  getFeedSalesHistory: (filters) => api.get('/retailer/feed-sales', { params: filters }),
  getAnalytics: (dateRange) => api.get('/retailer/analytics', { params: { dateRange } }),
};

export default api;

