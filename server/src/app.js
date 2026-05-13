const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const dotenv = require('dotenv');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// Load env vars
dotenv.config();

// Import routes
let authRoutes, farmerRoutes, treatmentRoutes, labRoutes, regulatorRoutes;
let consultationRoutes, adminRoutes, chatRoutes, aiRoutes, recoveryRoutes, faceRoutes, newsRoutes;
let prescriptionRoutes, chemistRoutes, labTestRoutes, mrlRoutes, retailerRoutes;

try {
  authRoutes = require('./routes/authRoutes');
  farmerRoutes = require('./routes/farmerRoutes');
  treatmentRoutes = require('./routes/treatmentRoutes');
  labRoutes = require('./routes/labRoutes');
  regulatorRoutes = require('./routes/regulatorRoutes');
  consultationRoutes = require('./routes/consultationRoutes');
  adminRoutes = require('./routes/adminRoutes');
  chatRoutes = require('./routes/chatRoutes');
  aiRoutes = require('./routes/aiRoutes');
  recoveryRoutes = require('./routes/recoveryRoutes');
  faceRoutes = require('./routes/faceRoutes');
  newsRoutes = require('./routes/newsRoutes');
  prescriptionRoutes = require('./routes/prescriptionRoutes');
  chemistRoutes = require('./routes/chemistRoutes');
  labTestRoutes = require('./routes/labTestRoutes');
  mrlRoutes = require('./routes/mrlRoutes');
  retailerRoutes = require('./routes/retailerRoutes');
  console.log('✅ All routes loaded successfully');
} catch (error) {
  console.error('❌ Error loading routes:', error);
  throw error;
}

const app = express();

// Security middleware
app.use(helmet());
app.use(cors({
  origin: function (origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    // Allow localhost and network IPs in development
    const allowedOrigins = [
      'http://localhost:3000',
      'http://127.0.0.1:3000',
    ];
    
    // Add FRONTEND_URL if set
    if (process.env.FRONTEND_URL) {
      allowedOrigins.push(process.env.FRONTEND_URL);
    }
    
    // In development, allow any local network IP (192.168.x.x, 10.x.x.x, etc.)
    if (process.env.NODE_ENV !== 'production') {
      const localNetworkRegex = /^http:\/\/(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[0-1])\.)/;
      if (localNetworkRegex.test(origin)) {
        return callback(null, true);
      }
      // Allow all origins in development (including mobile apps)
      return callback(null, true);
    }
    
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all in development for easier testing
    }
  },
  credentials: true,
}));

// Body parser - increased limit for base64 image uploads (10MB)
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Serve uploaded files
app.use('/uploads', express.static('uploads'));

// Root route
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: 'JEEVSARTHI API Server',
    version: '1.0.0',
    endpoints: {
      health: '/health',
      api: '/api',
      documentation: 'See API documentation for available endpoints',
    },
    timestamp: new Date().toISOString(),
  });
});

// Health check
app.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'JEEVSARTHI API is running',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// Favicon handler (to prevent 404 errors)
app.get('/favicon.ico', (req, res) => {
  res.status(204).end();
});

// API routes
// Test route to verify routing works
app.get('/api/test', (req, res) => {
  res.json({
    success: true,
    message: 'API routes are working',
    timestamp: new Date().toISOString(),
  });
});

// Route info endpoint (for debugging)
app.get('/api/routes', (req, res) => {
  res.json({
    success: true,
    message: 'Available API routes',
    routes: {
      auth: {
        login: 'POST /api/auth/login',
        register: 'POST /api/auth/register',
        google: 'POST /api/auth/google',
        me: 'GET /api/auth/me',
        changePassword: 'PUT /api/auth/change-password',
      },
      health: 'GET /health',
      test: 'GET /api/test',
    },
  });
});

// Mount auth routes
app.use('/api/auth', authRoutes);
console.log('✅ Auth routes mounted at /api/auth');

// Route for vet/farmer to search farmer by Aadhaar (must be before /api/farmer route)
// This allows both farmers and vets to access this route
const farmerController = require('./controllers/farmerController');
const { protect } = require('./middleware/auth');
const { authorize } = require('./middleware/role');
const { FARMER, VET, LAB } = require('./constants/roles');

// Define this route BEFORE mounting /api/farmer to avoid authorization conflict
app.get('/api/farmer/by-aadhaar/:aadhaarNumber', protect, authorize(FARMER, VET), farmerController.getFarmerByAadhaar);
app.get('/api/farmer/by-aadhaar-or-mobile/:aadhaarOrMobile', protect, authorize(FARMER, VET, LAB), farmerController.getFarmerByAadhaarOrMobile);

app.use('/api/farmer', farmerRoutes);
app.use('/api/treatments', treatmentRoutes);
app.use('/api/lab', labRoutes);
app.use('/api/regulator', regulatorRoutes);
app.use('/api/consultation', consultationRoutes);
app.use('/api/animal', require('./routes/animalRoutes'));
app.use('/api/vet', require('./routes/vetRoutes'));
app.use('/api/recovery', recoveryRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/face', faceRoutes);
app.use('/api/news', newsRoutes);
app.use('/api/prescription', prescriptionRoutes);
app.use('/api/chemist', chemistRoutes);
app.use('/api/lab-tests', labTestRoutes);
app.use('/api/mrl', mrlRoutes);
app.use('/api/retailer', retailerRoutes);
app.use('/api/agora', require('./routes/agoraRoutes'));
app.use('/api/videosdk', require('./routes/videosdkRoutes'));

// Public routes
app.get('/api/animals/:pashuAadhaarId', farmerController.getAnimalByPashuAadhaarId);

// Blockchain verification route (also checks for animal pashuAadhaarId)
app.get('/api/verify/:hash', async (req, res) => {
  try {
    const BlockchainRecord = require('./models/BlockchainRecord');
    const farmerService = require('./services/farmerService');
    
    // First check if it's a Pashu Aadhaar ID (starts with PASHU-)
    if (req.params.hash.startsWith('PASHU-')) {
      const animalResult = await farmerService.getAnimalByPashuAadhaarId(req.params.hash);
      if (animalResult.success) {
        return res.json({
          success: true,
          type: 'animal',
          data: animalResult.data,
        });
      }
    }

    // Otherwise, check blockchain records
    const record = await BlockchainRecord.findOne({ hash: req.params.hash });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: 'Hash not found',
      });
    }

    res.json({
      success: true,
      type: 'blockchain',
      data: {
        hash: record.hash,
        type: record.type,
        timestamp: record.timestamp,
        verified: record.verified,
        data: record.data,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Verification error',
    });
  }
});

// Error handling middleware
app.use(notFound);
app.use(errorHandler);

module.exports = app;

