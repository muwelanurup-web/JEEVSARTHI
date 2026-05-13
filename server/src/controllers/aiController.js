const aiService = require('../services/aiService');
const Treatment = require('../models/Treatment');
const Prescription = require('../models/Prescription');
const Animal = require('../models/Animal');
const { FARMER, VET } = require('../constants/roles');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

// Configure multer for image uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../../uploads/ai-images');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'ai-' + uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);
    if (extname && mimetype) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  },
});

/**
 * 1. AI Symptom Checker (Farmer)
 * POST /api/ai/symptom-checker
 */
exports.analyzeSymptoms = async (req, res) => {
  try {
    const { symptoms, animalId, language = 'hi' } = req.body;
    const userId = req.user.id;

    if (!symptoms || symptoms.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Symptoms are required',
      });
    }

    // Get animal data if animalId provided
    let animalData = {};
    if (animalId) {
      const animal = await Animal.findOne({
        _id: animalId,
        farmerId: userId,
      }).lean();
      
      if (animal) {
        animalData = {
          species: animal.species,
          breed: animal.breed,
          age: animal.age,
          ageUnit: animal.ageUnit,
          weight: animal.weight,
          weightUnit: animal.weightUnit,
          gender: animal.gender,
        };
      }
    }

    // Handle image upload if present
    let imagePath = null;
    if (req.file) {
      imagePath = req.file.path;
    }

    const analysis = await aiService.analyzeSymptoms(symptoms, imagePath, animalData);

    // Clean up uploaded image after processing
    if (imagePath) {
      try {
        await fs.unlink(imagePath);
      } catch (unlinkError) {
        console.warn('Failed to delete temporary image:', unlinkError);
      }
    }

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('Error in analyzeSymptoms:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to analyze symptoms',
    });
  }
};

/**
 * 2. Smart Medicine Guidance (Farmer)
 * POST /api/ai/medicine-check
 */
exports.checkMedicine = async (req, res) => {
  try {
    const { medicineName, animalId, language = 'hi' } = req.body;
    const userId = req.user.id;

    if (!medicineName || medicineName.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Medicine name is required',
      });
    }

    // Get animal data if animalId provided
    let animalData = {};
    if (animalId) {
      const animal = await Animal.findOne({
        _id: animalId,
        farmerId: userId,
      }).lean();
      
      if (animal) {
        animalData = {
          species: animal.species,
          age: animal.age,
          ageUnit: animal.ageUnit,
          weight: animal.weight,
          weightUnit: animal.weightUnit,
          gender: animal.gender,
        };
      }
    }

    const medicineInfo = await aiService.checkMedicineSafety(medicineName, animalData, language);

    res.json({
      success: true,
      data: medicineInfo,
    });
  } catch (error) {
    console.error('Error in checkMedicine:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to check medicine safety',
    });
  }
};

/**
 * 3. AI QR Scan Helper (Farmer & Vet)
 * POST /api/ai/analyze-history
 */
exports.analyzeHistory = async (req, res) => {
  try {
    const { animalId, language = 'hi' } = req.body;
    const userId = req.user.id;
    const userRole = req.user.role;
    const mongoose = require('mongoose');

    if (!animalId) {
      return res.status(400).json({
        success: false,
        message: 'Animal ID is required',
      });
    }

    // Find animal by either _id (ObjectId) or pashuAadhaarId (string)
    // Build query based on user role
    let animal;
    
    // Check if animalId is a valid ObjectId
    const isValidObjectId = mongoose.Types.ObjectId.isValid(animalId);
    
    // Build base query for animal search
    const baseAnimalQuery = {};
    if (userRole === FARMER) {
      baseAnimalQuery.farmerId = userId;
    }
    
    if (isValidObjectId) {
      // Try to find by _id first
      animal = await Animal.findOne({
        ...baseAnimalQuery,
        _id: animalId,
      }).lean();
    }
    
    // If not found by _id, try pashuAadhaarId, tagId, or earTagNumber
    if (!animal) {
      animal = await Animal.findOne({
        ...baseAnimalQuery,
        $or: [
          { pashuAadhaarId: animalId },
          { tagId: animalId },
          { earTagNumber: animalId },
        ],
      }).lean();
    }

    if (!animal) {
      return res.status(404).json({
        success: false,
        message: 'Animal not found',
      });
    }

    // Use the actual animal._id (ObjectId) for prescription query
    const actualAnimalId = animal._id;

    // Get last 5 prescriptions for analysis
    // For farmers, only show their own prescriptions
    // For vets, show all prescriptions for the animal
    const prescriptionQuery = { animalId: actualAnimalId };
    if (userRole === FARMER) {
      prescriptionQuery.farmerId = userId;
    }

    const prescriptions = await Prescription.find(prescriptionQuery)
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('vetId', 'name')
      .lean();

    console.log(`[analyzeHistory] Found ${prescriptions.length} prescriptions for animal ${actualAnimalId}`);

    // Try to get AI analysis, but handle errors gracefully
    let analysis;
    try {
      analysis = await aiService.analyzeAnimalHistory(actualAnimalId.toString(), prescriptions, language);
    } catch (aiError) {
      console.error('[analyzeHistory] AI Service Error:', aiError);
      // Return a basic analysis structure even if AI fails
      analysis = {
        summary: prescriptions.length > 0 
          ? `Found ${prescriptions.length} prescription(s) for this animal. Please consult a veterinarian for detailed analysis.`
          : 'No prescription history found for this animal.',
        amuRisk: 'Medium',
        amuDetails: 'AI analysis unavailable. Please consult a veterinarian.',
        withdrawalAlerts: [],
        mrlRisk: 'Medium',
        mrlDetails: 'Please consult a veterinarian for MRL risk assessment.',
        overallRisk: 'Medium',
        recommendations: ['Consult a veterinarian for detailed health assessment'],
        safeForSale: null,
        safeSaleDate: 'Please consult a veterinarian',
      };
    }

    res.json({
      success: true,
      data: {
        ...analysis,
        animalId: animal.pashuAadhaarId,
        recentPrescriptions: prescriptions.length,
      },
    });
  } catch (error) {
    console.error('[analyzeHistory] Error:', error);
    console.error('[analyzeHistory] Error Stack:', error.stack);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to analyze animal history',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

/**
 * 4. AI Prescription Helper (Veterinarian)
 * POST /api/ai/prescription-helper
 */
exports.suggestPrescription = async (req, res) => {
  try {
    const { symptoms, animalId } = req.body;
    const userId = req.user.id;

    if (!symptoms || symptoms.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Symptoms are required',
      });
    }

    // Get animal data
    let animalData = {};
    let treatmentHistory = [];

    if (animalId) {
      const animal = await Animal.findById(animalId).lean();
      if (animal) {
        animalData = {
          species: animal.species,
          breed: animal.breed,
          age: animal.age,
          ageUnit: animal.ageUnit,
          weight: animal.weight,
          weightUnit: animal.weightUnit,
          gender: animal.gender,
        };

        // Get treatment history
        treatmentHistory = await Treatment.find({
          animalId: animalId,
        })
          .sort({ dateGiven: -1 })
          .limit(5)
          .lean();
      }
    }

    const suggestions = await aiService.suggestPrescription(symptoms, animalData, treatmentHistory);

    res.json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    console.error('Error in suggestPrescription:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to suggest prescription',
    });
  }
};

/**
 * 5. AI Treatment Summary Generator (Veterinarian)
 * POST /api/ai/treatment-summary
 */
exports.generateSummary = async (req, res) => {
  try {
    const { treatmentId } = req.body;

    if (!treatmentId) {
      return res.status(400).json({
        success: false,
        message: 'Treatment ID is required',
      });
    }

    const treatment = await Treatment.findById(treatmentId)
      .populate('animalId', 'species breed age ageUnit weight weightUnit gender pashuAadhaarId')
      .lean();

    if (!treatment) {
      return res.status(404).json({
        success: false,
        message: 'Treatment not found',
      });
    }

    const animalData = {
      species: treatment.animalId?.species,
      breed: treatment.animalId?.breed,
      age: treatment.animalId?.age,
      ageUnit: treatment.animalId?.ageUnit,
      weight: treatment.animalId?.weight,
      weightUnit: treatment.animalId?.weightUnit,
      gender: treatment.animalId?.gender,
      pashuAadhaarId: treatment.animalId?.pashuAadhaarId,
    };

    const summary = await aiService.generateTreatmentSummary(treatment, animalData);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error in generateSummary:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate treatment summary',
    });
  }
};

/**
 * 6. AI Lab & MRL Helper (Veterinarian)
 * POST /api/ai/mrl-info
 */
exports.getMRLInfo = async (req, res) => {
  try {
    const { medicineName, species = 'cow', productType = 'milk' } = req.body;

    if (!medicineName || medicineName.trim() === '') {
      return res.status(400).json({
        success: false,
        message: 'Medicine name is required',
      });
    }

    const mrlInfo = await aiService.getMRLInformation(medicineName, species, productType);

    res.json({
      success: true,
      data: mrlInfo,
    });
  } catch (error) {
    console.error('Error in getMRLInfo:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to get MRL information',
    });
  }
};

/**
 * 7. Image-Based Diagnosis
 * POST /api/ai/image-diagnosis
 */
exports.analyzeImage = async (req, res) => {
  try {
    const { symptoms = '', animalId } = req.body;
    const userId = req.user.id;

    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Image file is required',
      });
    }

    const imagePath = req.file.path;

    // Get animal data if animalId provided
    let animalData = {};
    if (animalId) {
      const animal = await Animal.findOne({
        _id: animalId,
        farmerId: userId,
      }).lean();
      
      if (animal) {
        animalData = {
          species: animal.species,
          age: animal.age,
          ageUnit: animal.ageUnit,
        };
      }
    }

    const analysis = await aiService.analyzeImageDiagnosis(imagePath, symptoms, animalData);

    // Clean up uploaded image after processing
    try {
      await fs.unlink(imagePath);
    } catch (unlinkError) {
      console.warn('Failed to delete temporary image:', unlinkError);
    }

    res.json({
      success: true,
      data: analysis,
    });
  } catch (error) {
    console.error('Error in analyzeImage:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to analyze image',
    });
  }
};

/**
 * 8. AI AMU Pattern Detection (Admin/Regulator)
 * POST /api/ai/amu-patterns
 */
exports.detectAMUPatterns = async (req, res) => {
  try {
    const { district, timeRange = '30 days', startDate, endDate } = req.body;

    // Build date range query
    let dateQuery = {};
    if (startDate && endDate) {
      dateQuery = {
        dateGiven: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };
    } else {
      // Default to last 30 days
      const days = parseInt(timeRange) || 30;
      dateQuery = {
        dateGiven: {
          $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000),
        },
      };
    }

    // Build district query if provided
    let districtQuery = {};
    if (district) {
      // Assuming treatments are linked to animals which have location
      // This is a simplified query - adjust based on your schema
      districtQuery = {};
    }

    // Get treatments in the time range
    const treatments = await Treatment.find({
      ...dateQuery,
      ...districtQuery,
    })
      .populate('animalId', 'location')
      .sort({ dateGiven: -1 })
      .limit(1000) // Limit for performance
      .lean();

    // Filter by district if provided
    let filteredTreatments = treatments;
    if (district) {
      filteredTreatments = treatments.filter(t => 
        t.animalId?.location?.district === district
      );
    }

    const patterns = await aiService.detectAMUPatterns(filteredTreatments, district, timeRange);

    res.json({
      success: true,
      data: {
        ...patterns,
        totalTreatments: filteredTreatments.length,
        district: district || 'All districts',
        timeRange,
      },
    });
  } catch (error) {
    console.error('Error in detectAMUPatterns:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to detect AMU patterns',
    });
  }
};

/**
 * 9. AI Consultation Summary (Veterinarian)
 * POST /api/ai/consultation-summary
 */
exports.generateConsultationSummary = async (req, res) => {
  try {
    const { consultationId, conversationMessages = [], symptoms = '', animalId } = req.body;

    // Get animal data if animalId provided
    let animalData = {};
    if (animalId) {
      const animal = await Animal.findById(animalId).lean();
      if (animal) {
        animalData = {
          species: animal.species,
          pashuAadhaarId: animal.pashuAadhaarId,
        };
      }
    }

    const summary = await aiService.generateConsultationSummary(conversationMessages, symptoms, animalData);

    res.json({
      success: true,
      data: summary,
    });
  } catch (error) {
    console.error('Error in generateConsultationSummary:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to generate consultation summary',
    });
  }
};

/**
 * 10. AI Dashboard Insights
 * POST /api/ai/dashboard-insights
 */
exports.generateDashboardInsights = async (req, res) => {
  try {
    const { dashboardData = {}, timeRange = '30 days', role = 'farmer' } = req.body;
    const userId = req.user.id;

    // Validate inputs
    if (!timeRange || typeof timeRange !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid timeRange parameter',
      });
    }

    if (!role || typeof role !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Invalid role parameter',
      });
    }

    // Add timeout wrapper for AI generation (30 seconds max)
    const insightsPromise = aiService.generateDashboardInsights(dashboardData, timeRange, role);
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('AI generation timeout - request took too long')), 30000);
    });

    let insights;
    try {
      insights = await Promise.race([insightsPromise, timeoutPromise]);
    } catch (timeoutError) {
      // If timeout occurs, return a fallback response instead of failing completely
      console.warn('AI generation timed out, returning fallback insights');
      insights = {
        monthlyReport: 'AI insights generation is taking longer than expected. Please try again in a moment.',
        amuTrends: {
          trend: 'stable',
          percentageChange: 0,
          insights: 'Data analysis in progress',
          chartData: [],
        },
        amuDistribution: [],
        riskZones: [],
        complianceScores: {
          overall: 75,
          amu: 75,
          mrl: 75,
          dataReporting: 92,
          protocolAdherence: 81,
          districtWise: [],
        },
        keyFindings: ['AI analysis is processing. Please refresh in a moment for complete insights.'],
        recommendations: [],
        kpiCards: {
          totalAnimals: dashboardData.kpis?.totalFarms || 0,
          totalAMU: dashboardData.kpis?.totalAMU || 0,
          mrlCompliance: dashboardData.kpis?.mrlCompliance || 0,
          activeTreatments: dashboardData.kpis?.activeTreatments || 0,
          highRiskDrugs: 0,
          mrlComplianceNote: 'Data loading...',
        },
        aiRiskReport: {
          highAMUDistricts: [],
          tetracyclineOveruse: 0,
          pendingWithdrawalViolations: 0,
          prediction: 'Analysis in progress',
        },
        realTimeAMU: {
          syncStatus: 'processing',
          lastSync: new Date(),
          activities: [],
          hourlyUsage: [],
          topDrugs: [],
          speciesWise: [],
        },
        trendCharts: {
          amuTrend: { total: 0, change: 0, data: [] },
          mrlViolations: { total: 0, change: 0, data: [] },
          drugCategoryShare: { antibiotics: 0, change: 0, data: [] },
          labTurnaround: { average: 0, change: 0, data: [] },
        },
        rawResponse: 'Timeout - AI generation took too long',
      };
    }

    if (!insights) {
      return res.status(500).json({
        success: false,
        message: 'Failed to generate insights - no data returned',
      });
    }

    res.json({
      success: true,
      data: insights,
    });
  } catch (error) {
    // Don't log timeout errors as they're already handled gracefully
    if (!error.message || !error.message.includes('timeout')) {
      console.error('Error in generateDashboardInsights:', error);
    }
    
    // Provide more detailed error message
    let errorMessage = 'Failed to generate dashboard insights';
    if (error.message) {
      errorMessage = error.message;
    } else if (error.response) {
      errorMessage = `AI service error: ${error.response.statusText}`;
    }
    
    // If it's a timeout error, return fallback response instead of error
    if (error.message && error.message.includes('timeout')) {
      return res.json({
        success: true,
        data: {
          monthlyReport: 'AI insights generation is taking longer than expected. Please try again in a moment.',
          amuTrends: {
            trend: 'stable',
            percentageChange: 0,
            insights: 'Data analysis in progress',
            chartData: [],
          },
          amuDistribution: [],
          riskZones: [],
          complianceScores: {
            overall: 75,
            amu: 75,
            mrl: 75,
            dataReporting: 92,
            protocolAdherence: 81,
            districtWise: [],
          },
          keyFindings: ['AI analysis is processing. Please refresh in a moment for complete insights.'],
          recommendations: [],
          kpiCards: {
            totalAnimals: req.body.dashboardData?.kpis?.totalFarms || 0,
            totalAMU: req.body.dashboardData?.kpis?.totalAMU || 0,
            mrlCompliance: req.body.dashboardData?.kpis?.mrlCompliance || 0,
            activeTreatments: req.body.dashboardData?.kpis?.activeTreatments || 0,
            highRiskDrugs: 0,
            mrlComplianceNote: 'Data loading...',
          },
          aiRiskReport: {
            highAMUDistricts: [],
            tetracyclineOveruse: 0,
            pendingWithdrawalViolations: 0,
            prediction: 'Analysis in progress',
          },
          realTimeAMU: {
            syncStatus: 'processing',
            lastSync: new Date(),
            activities: [],
            hourlyUsage: [],
            topDrugs: [],
            speciesWise: [],
          },
          trendCharts: {
            amuTrend: { total: 0, change: 0, data: [] },
            mrlViolations: { total: 0, change: 0, data: [] },
            drugCategoryShare: { antibiotics: 0, change: 0, data: [] },
            labTurnaround: { average: 0, change: 0, data: [] },
          },
          rawResponse: 'Timeout - AI generation took too long',
        },
      });
    }
    
    res.status(500).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined,
    });
  }
};

/**
 * 11. AI Auto-Fill Form Helper
 * POST /api/ai/auto-fill
 */
exports.autoFillForm = async (req, res) => {
  try {
    const { formType = 'animal', existingData = {} } = req.body;
    const userId = req.user.id;

    // Handle image upload if present
    let imagePath = null;
    if (req.file) {
      imagePath = req.file.path;
    }

    const suggestions = await aiService.autoFillFormHelper(imagePath, formType, existingData);

    // Clean up uploaded image after processing
    if (imagePath) {
      try {
        await fs.unlink(imagePath);
      } catch (unlinkError) {
        console.warn('Failed to delete temporary image:', unlinkError);
      }
    }

    res.json({
      success: true,
      data: suggestions,
    });
  } catch (error) {
    console.error('Error in autoFillForm:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to auto-fill form',
    });
  }
};

/**
 * 12. Voice-to-Text Transcription
 * POST /api/ai/transcribe-voice
 */
exports.transcribeVoice = async (req, res) => {
  try {
    const { audioBase64, audioMimeType = 'audio/webm', language = 'hi' } = req.body;

    if (!audioBase64) {
      return res.status(400).json({
        success: false,
        message: 'Audio data is required',
      });
    }

    const transcription = await aiService.transcribeVoice(audioBase64, audioMimeType, language);

    res.json({
      success: true,
      data: transcription,
    });
  } catch (error) {
    console.error('Error in transcribeVoice:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Failed to transcribe voice',
    });
  }
};

// Export multer upload middleware
exports.upload = upload;

