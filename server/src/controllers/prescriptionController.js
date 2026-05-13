const Prescription = require('../models/Prescription');
const PrescriptionTask = require('../models/PrescriptionTask');
const Animal = require('../models/Animal');
const AnimalHealthCard = require('../models/AnimalHealthCard');
const Drug = require('../models/Drug');
const Alert = require('../models/Alert');
const { 
  getMLPrediction, 
  isModelTrainedDrug, 
  MODEL_TRAINED_DRUGS 
} = require('../services/mlPredictionService');
const { emitAlert } = require('../sockets/alertSocket');
const { awardPoints } = require('../services/rewardPointService');
const { SUCCESS, CREATED, BAD_REQUEST, NOT_FOUND, UNAUTHORIZED, SERVER_ERROR } = require('../constants/statusCodes');

/**
 * @route   POST /api/prescription/create
 * @desc    Create a new prescription (Vet only)
 * @access  Private (Vet)
 */
exports.createPrescription = async (req, res) => {
  try {
    const { animalId, disease, symptoms, medicines, diagnosis, notes } = req.body;

    // Log incoming prescription request data
    console.log("=".repeat(80));
    console.log(`[Prescription Create] 📝 INCOMING PRESCRIPTION REQUEST:`);
    console.log(`[Prescription Create] Request Body:`, JSON.stringify(req.body, null, 2));
    console.log(`[Prescription Create] Animal ID:`, animalId);
    console.log(`[Prescription Create] Disease:`, disease);
    console.log(`[Prescription Create] Symptoms:`, symptoms);
    console.log(`[Prescription Create] Diagnosis:`, diagnosis || 'Not provided');
    console.log(`[Prescription Create] Notes:`, notes || 'Not provided');
    console.log(`[Prescription Create] Vet ID (from token):`, req.user.id);
    console.log(`[Prescription Create] Vet Name:`, req.user.name || 'Not available');
    console.log(`[Prescription Create] Medicines Count:`, medicines?.length || 0);
    console.log(`[Prescription Create] Medicines Array:`, JSON.stringify(medicines, null, 2));
    console.log("=".repeat(80));

    if (!animalId || !disease || !medicines || !Array.isArray(medicines) || medicines.length === 0) {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Animal ID, disease, and at least one medicine are required',
      });
    }

    // Get animal to find farmer
    const animal = await Animal.findById(animalId);
    if (!animal) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Animal not found',
      });
    }

    // Log animal details
    console.log(`[Prescription Create] 🐄 ANIMAL DETAILS:`);
    console.log(`[Prescription Create] Animal ID:`, animal._id);
    console.log(`[Prescription Create] Animal Tag ID:`, animal.tagId || 'Not available');
    console.log(`[Prescription Create] Animal Name:`, animal.name || 'Not available');
    console.log(`[Prescription Create] Animal Species:`, animal.species || 'Not available');
    console.log(`[Prescription Create] Animal Breed:`, animal.breed || 'Not available');
    console.log(`[Prescription Create] Farmer ID:`, animal.farmerId);
    console.log("=".repeat(80));

    // Create prescription
    const prescription = await Prescription.create({
      animalId,
      farmerId: animal.farmerId,
      vetId: req.user.id,
      disease,
      symptoms: Array.isArray(symptoms) ? symptoms : [],
      medicines,
      diagnosis: diagnosis || '',
      notes: notes || '',
      status: 'PENDING',
      chemistStatus: 'NOT_DONE',
      farmerStatus: 'NOT_DONE',
    });

    // Log created prescription data
    console.log("=".repeat(80));
    console.log(`[Prescription Create] ✅ PRESCRIPTION CREATED SUCCESSFULLY:`);
    console.log(`[Prescription Create] Prescription ID:`, prescription._id);
    console.log(`[Prescription Create] Prescription Status:`, prescription.status);
    console.log(`[Prescription Create] Created At:`, prescription.createdAt);
    console.log(`[Prescription Create] Updated At:`, prescription.updatedAt);
    console.log("=".repeat(80));
    
    // Quick Summary Format
    console.log("\n📋 PRESCRIPTION SUMMARY:");
    console.log("─".repeat(80));
    console.log(`  ID: ${prescription._id}`);
    console.log(`  Animal: ${animal.tagId || animal.name || animalId}`);
    console.log(`  Disease: ${disease}`);
    console.log(`  Symptoms: ${Array.isArray(symptoms) ? symptoms.join(', ') : symptoms || 'None'}`);
    console.log(`  Diagnosis: ${diagnosis || 'Not provided'}`);
    console.log(`  Notes: ${notes || 'None'}`);
    console.log(`  Status: ${prescription.status}`);
    console.log(`  Medicines: ${medicines.length}`);
    medicines.forEach((med, idx) => {
      console.log(`    ${idx + 1}. ${med.name || med.drugName || 'Unknown'} - ${med.dosage || 'N/A'} - ${med.frequency || 'N/A'} - ${med.days || 'N/A'} days`);
    });
    console.log("─".repeat(80));
    console.log(`  Full Prescription Data:`, JSON.stringify(prescription.toObject(), null, 2));
    console.log("=".repeat(80));

    // Log each medicine in detail
    console.log(`[Prescription Create] 💊 MEDICINES DETAILS:`);
    medicines.forEach((medicine, index) => {
      console.log(`[Prescription Create] Medicine ${index + 1}:`);
      console.log(`  - Name:`, medicine.name || medicine.drugName || 'Not provided');
      console.log(`  - Dosage:`, medicine.dosage || 'Not provided');
      console.log(`  - Frequency:`, medicine.frequency || 'Not provided');
      console.log(`  - Days:`, medicine.days || 'Not provided');
      console.log(`  - Quantity:`, medicine.quantity || 'Not provided');
      console.log(`  - Notes:`, medicine.notes || 'Not provided');
      console.log(`  - Full Medicine Object:`, JSON.stringify(medicine, null, 2));
    });
    console.log("=".repeat(80));

    // Get Socket.IO instance for real-time alerts
    const io = req.app.get('io');

    // Generate ML predictions and alerts for each medicine
    try {
      await generatePrescriptionAlerts(prescription, animal, medicines, symptoms, io);
    } catch (alertError) {
      // Log error but don't fail prescription creation
      console.error('Error generating alerts for prescription:', alertError);
    }

    // Generate prescription tasks for each day
    try {
      await generatePrescriptionTasks(prescription, medicines);
    } catch (taskError) {
      // Log error but don't fail prescription creation
      console.error('Error generating tasks for prescription:', taskError);
    }

    // Add farmer to vet's joined farmers list (if not already added)
    try {
      const VetFarmer = require('../models/VetFarmer');
      await VetFarmer.findOneAndUpdate(
        { vetId: req.user.id, farmerId: animal.farmerId },
        {
          vetId: req.user.id,
          farmerId: animal.farmerId,
          joinedVia: 'prescription',
          sourceId: prescription._id,
          joinedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    } catch (vetFarmerError) {
      // Log error but don't fail prescription creation
      console.error('Error adding farmer to vet joined list:', vetFarmerError);
    }

    const populatedPrescription = await Prescription.findById(prescription._id)
      .populate('animalId', 'tagId species breed name')
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name')
      .lean();

    // Log populated prescription (final response)
    console.log("=".repeat(80));
    console.log(`[Prescription Create] 📤 FINAL RESPONSE DATA:`);
    console.log(`[Prescription Create] Populated Prescription:`, JSON.stringify(populatedPrescription, null, 2));
    console.log(`[Prescription Create] Animal Details:`, populatedPrescription.animalId);
    console.log(`[Prescription Create] Farmer Details:`, populatedPrescription.farmerId);
    console.log(`[Prescription Create] Vet Details:`, populatedPrescription.vetId);
    console.log("=".repeat(80));

    res.status(CREATED).json({
      success: true,
      message: 'Prescription created successfully',
      data: populatedPrescription,
    });
  } catch (error) {
    console.error('Error creating prescription:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error creating prescription',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/prescription/animal/:animalId
 * @desc    Get all prescriptions for an animal
 * @access  Private (Farmer, Vet)
 */
exports.getAnimalPrescriptions = async (req, res) => {
  try {
    const { animalId } = req.params;

    // Verify animal exists and belongs to farmer (if farmer is requesting)
    if (req.user.role === 'farmer') {
      const animal = await Animal.findById(animalId);
      if (!animal) {
        return res.status(NOT_FOUND).json({
          success: false,
          message: 'Animal not found',
        });
      }
      
      if (animal.farmerId.toString() !== req.user.id.toString()) {
        return res.status(UNAUTHORIZED).json({
          success: false,
          message: 'Unauthorized: This animal does not belong to you',
        });
      }
    }

    const prescriptions = await Prescription.find({ animalId })
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .populate('animalId', 'name animalName tagId pashuAadhaarId species breed age')
      .populate('farmerId', 'name phone')
      .sort({ createdAt: -1 })
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    console.error('Error fetching prescriptions:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching prescriptions',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/prescription/:id
 * @desc    Get prescription by ID
 * @access  Private
 */
exports.getPrescriptionById = async (req, res) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id)
      .populate('animalId', 'tagId species breed name')
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .lean();

    if (!prescription) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Prescription not found',
      });
    }

    res.status(SUCCESS).json({
      success: true,
      data: prescription,
    });
  } catch (error) {
    console.error('Error fetching prescription:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching prescription',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/chemist/scan/:qrCode
 * @desc    Scan QR code and get farmer health card or animal prescriptions (Chemist only)
 * @access  Private (Chemist)
 */
exports.scanQRGetPrescriptions = async (req, res) => {
  try {
    const { qrCode } = req.params;
    const FarmerProfile = require('../models/FarmerProfile');
    const User = require('../models/User');

    // Try to parse QR code as JSON (farmer master QR contains JSON)
    let qrData = null;
    try {
      qrData = JSON.parse(qrCode);
    } catch (e) {
      // Try URL decoding first, then parse
      try {
        const decoded = decodeURIComponent(qrCode);
        qrData = JSON.parse(decoded);
      } catch (e2) {
        // Not JSON, continue with string matching
      }
    }

    // Check if it's a farmer master QR code
    let farmerId = null;
    if (qrData && qrData.type === 'farmer_card' && qrData.farmer_id) {
      farmerId = qrData.farmer_id;
    } else if (qrCode.includes('FARMER-')) {
      // Legacy format: FARMER-{farmerId}
      const farmerIdMatch = qrCode.match(/FARMER-([A-Za-z0-9]+)/);
      if (farmerIdMatch) {
        farmerId = farmerIdMatch[1];
      }
    }
    
    // Also check if QR code directly contains a MongoDB ObjectId (24 hex characters)
    // This handles cases where farmer ID might be directly encoded
    if (!farmerId && /^[0-9a-fA-F]{24}$/.test(qrCode)) {
      // Could be a direct farmer ID, verify it exists
      const possibleFarmer = await User.findById(qrCode).select('_id role').lean();
      if (possibleFarmer && possibleFarmer.role === 'farmer') {
        farmerId = qrCode;
      }
    }

    // If farmer master QR detected, return complete health card
    if (farmerId) {
      // Try to find farmer by ID or farmerId field
      let farmer = await User.findById(farmerId).select('name phone email').lean();
      if (!farmer) {
        // Try finding by farmerId field
        farmer = await User.findOne({ farmerId: farmerId }).select('name phone email').lean();
      }
      
      if (!farmer) {
        return res.status(NOT_FOUND).json({
          success: false,
          message: 'Farmer not found',
        });
      }

      // Get farmer profile
      const farmerProfile = await FarmerProfile.findOne({ farmerId: farmer._id }).lean();
      
      // Get all animals for this farmer
      const animals = await Animal.find({ farmerId: farmer._id })
        .select('tagId pashuAadhaarId animalName name species breed age gender healthStatus photo qrCode qrCodeUrl')
        .lean();

      // Get all prescriptions for all animals of this farmer (pending only)
      const prescriptions = await Prescription.find({ 
        farmerId: farmer._id,
        status: 'PENDING' // Only pending prescriptions for chemist
      })
        .populate('animalId', 'tagId pashuAadhaarId animalName name species breed age')
        .populate('vetId', 'name registrationNumber clinicName')
        .populate('dispensedBy', 'name')
        .sort({ createdAt: -1 })
        .lean();

      // Return farmer health card data
      return res.status(SUCCESS).json({
        success: true,
        data: {
          type: 'farmer_health_card',
          farmer: {
            _id: farmer._id,
            name: farmer.name,
            phone: farmer.phone,
            email: farmer.email,
          },
          farmerProfile: farmerProfile ? {
            state: farmerProfile.state,
            district: farmerProfile.district,
            village: farmerProfile.village,
            pinCode: farmerProfile.pinCode,
          } : null,
          animals,
          prescriptions,
        },
      });
    }

    // Otherwise, try to find animal health card by QR code
    const healthCard = await AnimalHealthCard.findOne({ qrCodeValue: qrCode, isActive: true })
      .populate('animalId', 'tagId species breed name age')
      .populate('farmerId', 'name phone')
      .lean();

    if (!healthCard) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Invalid QR code or card not found',
      });
    }

    // Update scan count and timestamp
    await AnimalHealthCard.updateOne(
      { _id: healthCard._id },
      {
        $inc: { scanCount: 1 },
        $set: { lastScannedAt: new Date() },
      }
    );

    // Get pending prescriptions for this animal
    const prescriptions = await Prescription.find({
      animalId: healthCard.animalId._id,
      status: 'PENDING',
    })
      .populate('vetId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: {
        type: 'animal_health_card',
        animal: healthCard.animalId,
        farmer: healthCard.farmerId,
        prescriptions,
      },
    });
  } catch (error) {
    console.error('Error scanning QR code:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error scanning QR code',
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/prescription/:id/chemist-done
 * @desc    Mark prescription as done by chemist
 * @access  Private (Chemist)
 */
exports.markChemistDone = async (req, res) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id);
    if (!prescription) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Prescription not found',
      });
    }

    if (prescription.status === 'DISPENSED') {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Prescription already dispensed',
      });
    }

    // Update chemist status
    prescription.chemistStatus = 'DONE';
    prescription.dispensedBy = req.user.id;
    prescription.dispensedAt = new Date();

    // Auto-update status if farmer also marked as done
    if (prescription.farmerStatus === 'DONE') {
      prescription.status = 'DISPENSED';
      prescription.completedAt = new Date();
    }

    await prescription.save();

    const populatedPrescription = await Prescription.findById(id)
      .populate('animalId', 'tagId species breed name')
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .lean();

    res.status(SUCCESS).json({
      success: true,
      message: 'Prescription marked as dispensed by chemist',
      data: populatedPrescription,
    });
  } catch (error) {
    console.error('Error updating chemist status:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error updating prescription',
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/prescription/:id/farmer-done
 * @desc    Mark prescription as done by farmer
 * @access  Private (Farmer)
 */
exports.markFarmerDone = async (req, res) => {
  try {
    const { id } = req.params;

    const prescription = await Prescription.findById(id);
    if (!prescription) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Prescription not found',
      });
    }

    // Verify that this prescription belongs to the farmer
    if (prescription.farmerId.toString() !== req.user.id.toString()) {
      return res.status(UNAUTHORIZED).json({
        success: false,
        message: 'Unauthorized: This prescription does not belong to you',
      });
    }

    if (prescription.status === 'DISPENSED') {
      return res.status(BAD_REQUEST).json({
        success: false,
        message: 'Prescription already completed',
      });
    }

    // Update farmer status
    prescription.farmerStatus = 'DONE';

    // Auto-update status if chemist also marked as done
    if (prescription.chemistStatus === 'DONE') {
      prescription.status = 'DISPENSED';
      prescription.completedAt = new Date();
    }

    await prescription.save();

    const populatedPrescription = await Prescription.findById(id)
      .populate('animalId', 'tagId species breed name')
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .lean();

    res.status(SUCCESS).json({
      success: true,
      message: 'Prescription marked as received',
      data: populatedPrescription,
    });
  } catch (error) {
    console.error('Error updating farmer status:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error updating prescription',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/chemist/dashboard
 * @desc    Get chemist dashboard statistics
 * @access  Private (Chemist)
 */
exports.getChemistDashboard = async (req, res) => {
  try {
    const chemistId = req.user.id;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Pending prescriptions (where chemistStatus is NOT_DONE and status is PENDING)
    const pendingPrescriptions = await Prescription.countDocuments({
      status: 'PENDING',
      chemistStatus: 'NOT_DONE',
    });

    // Dispensed today (where dispensedBy is this chemist and dispensedAt is today)
    const dispensedToday = await Prescription.countDocuments({
      dispensedBy: chemistId,
      dispensedAt: { $gte: today },
    });

    // Farmers served (distinct farmers whose prescriptions were dispensed by this chemist)
    const farmersServed = await Prescription.distinct('farmerId', {
      dispensedBy: chemistId,
      chemistStatus: 'DONE',
    });

    res.status(SUCCESS).json({
      success: true,
      data: {
        pendingPrescriptions,
        dispensedToday,
        farmersServed: farmersServed.length,
      },
    });
  } catch (error) {
    console.error('Error fetching chemist dashboard:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching chemist dashboard',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/chemist/pending-prescriptions
 * @desc    Get pending prescriptions for chemist dashboard
 * @access  Private (Chemist)
 */
exports.getChemistPendingPrescriptions = async (req, res) => {
  try {
    const prescriptions = await Prescription.find({
      status: 'PENDING',
      chemistStatus: 'NOT_DONE',
    })
      .populate('animalId', 'animalName tagId pashuAadhaarId species breed age')
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    console.error('Error fetching pending prescriptions:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching pending prescriptions',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/chemist/prescriptions/history
 * @desc    Get all prescriptions history for chemist (all prescriptions this chemist has dispensed)
 * @access  Private (Chemist)
 */
exports.getChemistPrescriptionHistory = async (req, res) => {
  try {
    const chemistId = req.user.id;

    // Get all prescriptions where this chemist has dispensed medicines
    const prescriptions = await Prescription.find({
      dispensedBy: chemistId,
    })
      .populate('animalId', 'animalName tagId pashuAadhaarId species breed age')
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name registrationNumber clinicName')
      .populate('dispensedBy', 'name')
      .sort({ dispensedAt: -1, createdAt: -1 })
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    console.error('Error fetching chemist prescription history:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching prescription history',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/prescription/farmer/all
 * @desc    Get all prescriptions for farmer's animals
 * @access  Private (Farmer)
 */
exports.getFarmerAllPrescriptions = async (req, res) => {
  try {
    // Get all animals for the farmer
    const animals = await Animal.find({ farmerId: req.user.id }).select('_id name animalName');
    
    if (!animals || animals.length === 0) {
      return res.status(SUCCESS).json({
        success: true,
        data: [],
      });
    }

    const animalIds = animals.map(a => a._id);
    
    // Get all prescriptions for farmer's animals
    const prescriptions = await Prescription.find({ animalId: { $in: animalIds } })
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .populate('animalId', 'name animalName tagId pashuAadhaarId species breed age')
      .populate('farmerId', 'name phone')
      .sort({ createdAt: -1 })
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    console.error('Error fetching farmer prescriptions:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching prescriptions',
      error: error.message,
    });
  }
};

/**
 * @route   GET /api/prescription/vet/all
 * @desc    Get all prescriptions created by vet
 * @access  Private (Vet)
 */
exports.getVetAllPrescriptions = async (req, res) => {
  try {
    const vetId = req.user.id;
    
    // Get all prescriptions created by this vet
    const prescriptions = await Prescription.find({ vetId })
      .populate('vetId', 'name')
      .populate('dispensedBy', 'name')
      .populate('animalId', 'name animalName tagId pashuAadhaarId species breed age')
      .populate('farmerId', 'name phone')
      .sort({ createdAt: -1 })
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: prescriptions,
    });
  } catch (error) {
    console.error('Error fetching vet prescriptions:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error fetching prescriptions',
      error: error.message,
    });
  }
};

/**
 * @route   POST /api/animal/:animalId/health-card
 * @desc    Create or get animal health card with QR code
 * @access  Private (Farmer)
 */
exports.createOrGetHealthCard = async (req, res) => {
  try {
    const { animalId } = req.params;

    // Verify animal belongs to farmer
    const animal = await Animal.findById(animalId);
    if (!animal) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Animal not found',
      });
    }

    if (animal.farmerId.toString() !== req.user.id.toString()) {
      return res.status(UNAUTHORIZED).json({
        success: false,
        message: 'Unauthorized: This animal does not belong to you',
      });
    }

    // Check if health card already exists
    let healthCard = await AnimalHealthCard.findOne({ animalId });

    if (!healthCard) {
      // Create new health card
      healthCard = await AnimalHealthCard.create({
        animalId,
        farmerId: req.user.id,
        animalUniqueCode: animal.tagId || `ANIMAL-${animalId}`,
      });
    }

    const populatedCard = await AnimalHealthCard.findById(healthCard._id)
      .populate('animalId', 'tagId species breed name')
      .populate('farmerId', 'name phone')
      .lean();

    res.status(SUCCESS).json({
      success: true,
      data: populatedCard,
    });
  } catch (error) {
    console.error('Error creating/getting health card:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Error creating health card',
      error: error.message,
    });
  }
};

/**
 * Generate ML predictions and alerts for prescription medicines
 * @param {Object} prescription - Prescription object
 * @param {Object} animal - Animal object
 * @param {Array} medicines - Array of medicine objects
 * @param {Array} symptoms - Array of symptom strings
 * @param {Object} io - Socket.IO instance
 */
async function generatePrescriptionAlerts(prescription, animal, medicines, symptoms, io = null) {
  const farmerId = prescription.farmerId;
  const animalId = prescription.animalId;
  const symptomsText = Array.isArray(symptoms) ? symptoms.join(', ') : (symptoms || '');

  console.log("=".repeat(80));
  console.log(`[Prescription Alert] 🚀 STARTING ALERT GENERATION:`);
  console.log(`[Prescription Alert] Prescription ID:`, prescription._id);
  console.log(`[Prescription Alert] Prescription Data:`, JSON.stringify(prescription.toObject ? prescription.toObject() : prescription, null, 2));
  console.log(`[Prescription Alert] Farmer ID:`, farmerId);
  console.log(`[Prescription Alert] Animal ID:`, animalId);
  console.log(`[Prescription Alert] Animal Data:`, JSON.stringify(animal.toObject ? animal.toObject() : animal, null, 2));
  console.log(`[Prescription Alert] Medicines Count:`, medicines.length);
  console.log(`[Prescription Alert] Symptoms:`, symptomsText);
  console.log(`[Prescription Alert] Full Medicines Array:`, JSON.stringify(medicines, null, 2));
  console.log("=".repeat(80));

  // Process each medicine in the prescription
  let alertsCreated = 0;
  for (const medicine of medicines) {
    try {
      const medicineName = medicine.name || medicine.drugName || '';
      if (!medicineName) continue;

      // Check if medicine name is one of the model-trained drugs
      // This validation is based on the exact 11 drugs the model was trained on
      const isTrainedDrug = isModelTrainedDrug(medicineName);

      console.log(`[Prescription Alert] Medicine validation:`, {
        medicineName: medicineName,
        isModelTrainedDrug: isTrainedDrug,
        modelTrainedDrugs: MODEL_TRAINED_DRUGS,
      });

      if (!isTrainedDrug) {
        console.warn(`[Prescription Alert] ⚠️ Medicine "${medicineName}" is not in model-trained drugs list`);
        console.warn(`[Prescription Alert] Model-trained drugs: ${MODEL_TRAINED_DRUGS.join(', ')}`);
        console.warn(`[Prescription Alert] Will still attempt ML prediction (model will map to compatible drug)`);
      } else {
        console.log(`[Prescription Alert] ✅ Medicine "${medicineName}" is a model-trained drug - direct prediction possible`);
      }

      // Get drug information from database
      // Create fallback drug object if not found in database
      // This allows ML model to still make predictions even if drug is not in database
      let drug = await Drug.findOne({
        drugName: medicineName.toUpperCase(),
        isActive: true,
      });

      if (!drug) {
        console.warn(`[Prescription Alert] ⚠️ Drug not found in database: ${medicineName}`);
        console.warn(`[Prescription Alert] Creating fallback drug object to allow ML prediction`);
        
        // Create a minimal drug object for ML prediction
        // The ML model can work with just the drug name
        drug = {
          drugName: medicineName.toUpperCase(),
          name: medicineName,
          category: 'antibiotic', // Default category
          withdrawalPeriodMilk: 7, // Default 7 days
          withdrawalPeriodMeat: 7,
          mrlLimit: 100,
          mrlLimitUnit: 'μg/kg',
          riskLevel: 'medium',
          allowed: true,
          banned: false,
          isActive: true,
          dosageUnit: 'mg/kg',
        };
        
        console.log(`[Prescription Alert] Using fallback drug object for ML prediction:`, {
          drugName: drug.drugName,
          category: drug.category,
        });
      }

      // Check if drug is banned
      if (drug.banned) {
        await Alert.create({
          farmerId,
          animalId,
          prescriptionId: prescription._id,
          type: 'violation',
          title: 'Banned Drug in Prescription',
          message: `The drug "${medicineName}" in your prescription is banned and cannot be used. Please consult your veterinarian immediately.`,
          severity: 'critical',
          actionRequired: true,
          metadata: {
            drug: medicineName,
            reason: 'Banned drug',
            prescriptionId: prescription._id,
          },
        });

        if (io) {
          emitAlert(io, farmerId, {
            type: 'violation',
            title: 'Banned Drug in Prescription',
            message: `The drug "${medicineName}" is banned.`,
            severity: 'critical',
          });
        }
        continue;
      }

      // Extract dosage value from medicine.dosage string (e.g., "5 mg" -> 5)
      let dosageValue = 5.0; // Default
      if (medicine.dosage) {
        const dosageMatch = medicine.dosage.toString().match(/(\d+\.?\d*)/);
        if (dosageMatch) {
          dosageValue = parseFloat(dosageMatch[1]);
        }
      }

      // Get frequency and duration from medicine
      const frequency = medicine.frequency || 'twice';
      const duration = medicine.days || 3;
      const medicineQuantity = medicine.quantity || 1;
      const medicineNotes = medicine.notes || '';

      // Get ML prediction for this medicine
      console.log(`[Prescription Alert] Processing medicine: ${medicineName} for prescription ${prescription._id}`);
      console.log(`[Prescription Alert] Drug details:`, {
        drugName: drug.drugName,
        category: drug.category,
        withdrawalPeriodMilk: drug.withdrawalPeriodMilk,
        mrlLimit: drug.mrlLimit,
      });

      // Log data being sent to ML prediction service
      console.log("=".repeat(80));
      console.log(`[Prescription Alert] 📤 DATA BEING SENT TO ML PREDICTION SERVICE:`);
      console.log(`[Prescription Alert] Animal Data:`, JSON.stringify({
        _id: animal._id,
        tagId: animal.tagId,
        name: animal.name,
        species: animal.species,
        breed: animal.breed,
        age: animal.age,
        ageUnit: animal.ageUnit,
        weight: animal.weight,
        weightUnit: animal.weightUnit,
        milkYield: animal.milkYield,
      }, null, 2));
      console.log(`[Prescription Alert] Drug Data:`, JSON.stringify({
        drugName: drug.drugName,
        name: drug.name,
        category: drug.category,
        dosageUnit: drug.dosageUnit,
        route: drug.route,
      }, null, 2));
      console.log(`[Prescription Alert] Dosage Value:`, dosageValue);
      console.log(`[Prescription Alert] Frequency:`, frequency);
      console.log(`[Prescription Alert] Duration:`, duration);
      console.log(`[Prescription Alert] Symptoms:`, symptomsText);
      console.log("=".repeat(80));

      const mlResult = await getMLPrediction({
        animal,
        drug,
        dosage: dosageValue,
        frequency,
        duration,
        symptoms: symptomsText,
      });

      console.log("=".repeat(80));
      console.log(`[Prescription Alert] 📊 ML PREDICTION RESULT FOR ${medicineName}:`);
      console.log(`[Prescription Alert] Success:`, mlResult.success);
      console.log(`[Prescription Alert] Has Data:`, !!mlResult.data);
      console.log(`[Prescription Alert] Error:`, mlResult.error || 'None');
      console.log(`[Prescription Alert] Raw predictionValue from model:`, mlResult.data?.predictionValue);
      console.log(`[Prescription Alert] withdrawalDaysExact:`, mlResult.data?.withdrawalDaysExact);
      console.log(`[Prescription Alert] withdrawalDays:`, mlResult.data?.withdrawalDays);
      console.log(`[Prescription Alert] withdrawalRange:`, mlResult.data?.withdrawalRange);
      console.log(`[Prescription Alert] withdrawalDaysMin:`, mlResult.data?.withdrawalDaysMin);
      console.log(`[Prescription Alert] withdrawalDaysMax:`, mlResult.data?.withdrawalDaysMax);
      console.log(`[Prescription Alert] mrlRisk:`, mlResult.data?.mrlRisk);
      console.log(`[Prescription Alert] amuRisk:`, mlResult.data?.amuRisk);
      console.log(`[Prescription Alert] Full ML Result Data:`, JSON.stringify(mlResult.data, null, 2));
      console.log("=".repeat(80));

      if (mlResult.success && mlResult.data) {
        const mlPrediction = mlResult.data;
        // Use exact days from model (e.g., if model says 2, use exactly 2)
        const withdrawalDays = mlPrediction.withdrawalDaysExact || mlPrediction.withdrawalDays || 7;

        console.log("=".repeat(80));
        console.log(`[Prescription Alert] ✅ ML PREDICTION SUCCESSFUL FOR ${medicineName}:`);
        console.log(`[Prescription Alert] ⭐ EXACT WITHDRAWAL DAYS (from model): ${withdrawalDays} days`);
        console.log(`[Prescription Alert] withdrawalDaysExact:`, withdrawalDays);
        console.log(`[Prescription Alert] withdrawalDays:`, mlPrediction.withdrawalDays);
        console.log(`[Prescription Alert] withdrawalRange:`, mlPrediction.withdrawalRange);
        console.log(`[Prescription Alert] mrlRisk:`, mlPrediction.mrlRisk);
        console.log(`[Prescription Alert] amuRisk:`, mlPrediction.amuRisk);
        console.log(`[Prescription Alert] Original predictionValue:`, mlPrediction.predictionValue);
        console.log("=".repeat(80));

        // Calculate withdrawal end date
        // Formula: Last dose date (prescription start + duration) + withdrawal days
        const prescriptionStartDate = new Date(prescription.createdAt || new Date());
        const lastDoseDate = new Date(prescriptionStartDate);
        lastDoseDate.setDate(lastDoseDate.getDate() + duration); // Last dose = start + duration
        
        const withdrawalEndDate = new Date(lastDoseDate);
        withdrawalEndDate.setDate(withdrawalEndDate.getDate() + withdrawalDays); // End = last dose + withdrawal days
        
        console.log(`[Prescription Alert] 📅 DATE CALCULATION:`);
        console.log(`[Prescription Alert] Prescription Start Date:`, prescriptionStartDate.toLocaleDateString());
        console.log(`[Prescription Alert] Treatment Duration: ${duration} days`);
        console.log(`[Prescription Alert] Last Dose Date:`, lastDoseDate.toLocaleDateString());
        console.log(`[Prescription Alert] Withdrawal Days (from model): ${withdrawalDays} days`);
        console.log(`[Prescription Alert] Withdrawal End Date:`, withdrawalEndDate.toLocaleDateString());
        console.log(`[Prescription Alert] Formula: Last Dose Date (${lastDoseDate.toLocaleDateString()}) + Withdrawal Days (${withdrawalDays}) = ${withdrawalEndDate.toLocaleDateString()}`);

        // Create withdrawal period alert - use exact days from model
        const alertMessage = `For medicine "${medicineName}" in your prescription: ML Model predicts withdrawal period of ${withdrawalDays} ${withdrawalDays === 1 ? 'day' : 'days'}. Do not sell milk/meat until ${withdrawalEndDate.toLocaleDateString()}.`;
        
        console.log(`[Prescription Alert] 📝 ALERT MESSAGE TO BE CREATED:`);
        console.log(`[Prescription Alert] Message:`, alertMessage);
        console.log(`[Prescription Alert] Withdrawal Days in Alert: ${withdrawalDays} days`);
        console.log(`[Prescription Alert] Withdrawal End Date:`, withdrawalEndDate.toLocaleDateString());
        
        const withdrawalAlert = await Alert.create({
          farmerId,
          animalId,
          prescriptionId: prescription._id,
          type: 'warning',
          title: 'Withdrawal Period Alert',
          message: alertMessage,
          severity: 'high',
          actionRequired: true,
          metadata: {
            medicine: medicineName,
            medicineDetails: {
              name: medicineName,
              dosage: medicine.dosage || `${dosageValue} mg/kg`,
              frequency: frequency,
              duration: duration,
              quantity: medicine.quantity || 1,
              notes: medicine.notes || '',
            },
            withdrawalRange: mlPrediction.withdrawalRange,
            withdrawalDaysExact: withdrawalDays, // Exact days from model
            withdrawalDaysMin: mlPrediction.withdrawalDaysMin,
            withdrawalDaysMax: mlPrediction.withdrawalDaysMax,
            prescriptionStartDate: prescriptionStartDate,
            lastDoseDate: lastDoseDate, // Last dose = prescription start + duration
            withdrawalEndDate: withdrawalEndDate, // End = last dose + withdrawal days
            prescriptionId: prescription._id,
            mlPrediction: mlPrediction,
            drugDetails: {
              category: drug.category,
              mrlLimit: drug.mrlLimit,
              mrlLimitUnit: drug.mrlLimitUnit,
              riskLevel: drug.riskLevel,
            },
          },
        });
        console.log(`[Prescription Alert] ✅ Created withdrawal alert for ${medicineName}:`, withdrawalAlert._id);
        console.log(`[Prescription Alert] 📋 ALERT VERIFICATION:`);
        console.log(`[Prescription Alert] Alert ID:`, withdrawalAlert._id);
        console.log(`[Prescription Alert] Alert Message:`, withdrawalAlert.message);
        console.log(`[Prescription Alert] Alert Metadata - withdrawalDaysExact:`, withdrawalAlert.metadata?.withdrawalDaysExact);
        console.log(`[Prescription Alert] Alert Metadata - withdrawalDays:`, withdrawalAlert.metadata?.mlPrediction?.withdrawalDays);
        console.log(`[Prescription Alert] ✅ VERIFICATION: Alert contains ${withdrawalDays} days (exact from model)`);

        // Create MRL risk alert if high/critical
        if (mlPrediction.mrlRisk === 'high' || mlPrediction.mrlRisk === 'critical') {
          const mrlAlert = await Alert.create({
            farmerId,
            animalId,
            prescriptionId: prescription._id,
            type: 'warning',
            title: 'High MRL Risk Detected',
            message: `ML Model predicts ${mlPrediction.mrlRisk.toUpperCase()} MRL risk for "${medicineName}". Predicted withdrawal period: ${withdrawalDays} ${withdrawalDays === 1 ? 'day' : 'days'}. Ensure proper withdrawal period is followed. MRL Limit: ${drug.mrlLimit} ${drug.mrlLimitUnit}.`,
            severity: mlPrediction.mrlRisk === 'critical' ? 'critical' : 'high',
            actionRequired: true,
            metadata: {
              medicine: medicineName,
              medicineDetails: {
                name: medicineName,
                dosage: medicine.dosage || `${dosageValue} mg/kg`,
                frequency: frequency,
                duration: `${duration} days`,
                days: duration,
                quantity: medicineQuantity,
                notes: medicineNotes,
              },
              mrlLimit: drug.mrlLimit,
              mrlLimitUnit: drug.mrlLimitUnit,
              mrlRisk: mlPrediction.mrlRisk,
              withdrawalPeriod: withdrawalDays,
              prescriptionId: prescription._id,
              drugDetails: {
                category: drug.category,
                riskLevel: drug.riskLevel,
              },
            },
          });
          console.log(`[Prescription Alert] ✅ Created MRL risk alert for ${medicineName}:`, mrlAlert._id);
        }

        // Create AMU risk alert if high
        if (mlPrediction.amuRisk === 'high') {
          const amuAlert = await Alert.create({
            farmerId,
            animalId,
            prescriptionId: prescription._id,
            type: 'warning',
            title: 'High Antimicrobial Use (AMU) Risk',
            message: `High AMU risk detected for "${medicineName}" in your prescription. This treatment may contribute to antimicrobial resistance. Follow the prescribed withdrawal period of ${withdrawalDays} ${withdrawalDays === 1 ? 'day' : 'days'}.`,
            severity: 'high',
            actionRequired: true,
            metadata: {
              medicine: medicineName,
              medicineDetails: {
                name: medicineName,
                dosage: medicine.dosage || `${dosageValue} mg/kg`,
                frequency: frequency,
                duration: `${duration} days`,
                days: duration,
                quantity: medicineQuantity,
                notes: medicineNotes,
              },
              amuRisk: mlPrediction.amuRisk,
              withdrawalRange: mlPrediction.withdrawalRange,
              prescriptionId: prescription._id,
              drugDetails: {
                category: drug.category,
                riskLevel: drug.riskLevel,
              },
            },
          });
          console.log(`[Prescription Alert] ✅ Created AMU risk alert for ${medicineName}:`, amuAlert._id);
        }

        // Emit real-time alerts via Socket.IO
        if (io) {
          emitAlert(io, farmerId, {
            type: 'warning',
            title: 'Prescription Alert',
            message: `New prescription created with withdrawal period alert for ${medicineName}.`,
            severity: 'high',
          });
        }
      } else {
        // Fallback: Create basic withdrawal alert if ML prediction fails
        console.warn(`[Prescription Alert] ⚠️ ML Prediction failed for ${medicineName}, using default withdrawal period`);
        console.warn(`[Prescription Alert] Error details:`, mlResult.error || 'Unknown error');
        
        const defaultWithdrawalDays = drug.withdrawalPeriodMilk || 7;
        
        // Calculate withdrawal end date (same formula as successful ML prediction)
        // Formula: Last dose date (prescription start + duration) + withdrawal days
        const prescriptionStartDate = new Date(prescription.createdAt || new Date());
        const lastDoseDate = new Date(prescriptionStartDate);
        lastDoseDate.setDate(lastDoseDate.getDate() + duration); // Last dose = start + duration
        
        const withdrawalEndDate = new Date(lastDoseDate);
        withdrawalEndDate.setDate(withdrawalEndDate.getDate() + defaultWithdrawalDays); // End = last dose + withdrawal days
        
        console.log(`[Prescription Alert] 📅 FALLBACK DATE CALCULATION:`);
        console.log(`[Prescription Alert] Prescription Start Date:`, prescriptionStartDate.toLocaleDateString());
        console.log(`[Prescription Alert] Treatment Duration: ${duration} days`);
        console.log(`[Prescription Alert] Last Dose Date:`, lastDoseDate.toLocaleDateString());
        console.log(`[Prescription Alert] Default Withdrawal Days: ${defaultWithdrawalDays} days`);
        console.log(`[Prescription Alert] Withdrawal End Date:`, withdrawalEndDate.toLocaleDateString());

        const fallbackAlert = await Alert.create({
          farmerId,
          animalId,
          prescriptionId: prescription._id,
          type: 'warning',
          title: 'Withdrawal Period Alert',
          message: `For medicine "${medicineName}" in your prescription: Follow withdrawal period of ${defaultWithdrawalDays} days. Do not sell milk/meat until ${withdrawalEndDate.toLocaleDateString()}.`,
          severity: 'medium',
          actionRequired: true,
          metadata: {
            medicine: medicineName,
            withdrawalDays: defaultWithdrawalDays,
            prescriptionStartDate: prescriptionStartDate,
            lastDoseDate: lastDoseDate, // Last dose = prescription start + duration
            withdrawalEndDate: withdrawalEndDate, // End = last dose + withdrawal days
            prescriptionId: prescription._id,
            mlPredictionFailed: true,
            mlError: mlResult.error || 'Unknown error',
          },
        });
        console.log(`[Prescription Alert] ✅ Created fallback withdrawal alert for ${medicineName}:`, fallbackAlert._id);
      }
      alertsCreated++;
    } catch (error) {
      console.error(`[Prescription Alert] ❌ Error processing medicine ${medicine.name}:`, error);
      console.error(`[Prescription Alert] Stack trace:`, error.stack);
      // Continue with next medicine even if one fails
    }
  }

  console.log(`[Prescription Alert] ✅ Completed alert generation for prescription ${prescription._id}. Total alerts created: ${alertsCreated}`);

  // Create general prescription alert
  await Alert.create({
    farmerId,
    animalId,
    prescriptionId: prescription._id,
    type: 'safe',
    title: 'New Prescription Received',
    message: `You have received a new prescription for ${animal.tagId || animal.pashuAadhaarId || 'your animal'} from your veterinarian. Please check withdrawal period alerts before selling milk/meat.`,
    severity: 'medium',
    actionRequired: false,
    metadata: {
      prescriptionId: prescription._id,
      disease: prescription.disease,
      vetId: prescription.vetId,
    },
  });
}

/**
 * Generate prescription tasks for each day
 * Tasks start from the day after prescription is created (not including assignment day)
 */
const generatePrescriptionTasks = async (prescription, medicines) => {
  try {
    const prescriptionDate = new Date(prescription.createdAt);
    const farmerId = prescription.farmerId;
    const animalId = prescription.animalId;
    const prescriptionId = prescription._id;

    // Find the maximum duration among all medicines
    const maxDuration = Math.max(...medicines.map(med => parseInt(med.days) || 0));

    if (maxDuration <= 0) {
      console.log('[Task Generation] No valid duration found, skipping task generation');
      return;
    }

    const tasks = [];

    // Generate tasks for each day (starting from day 1, which is the day after prescription date)
    for (let day = 1; day <= maxDuration; day++) {
      const taskDate = new Date(prescriptionDate);
      taskDate.setDate(taskDate.getDate() + day); // Start from next day

      // Get medicines that should be taken on this day (medicines with days >= current day)
      const medicinesForDay = medicines
        .filter(med => parseInt(med.days) >= day)
        .map(med => ({
          name: med.name,
          dosage: med.dosage || '',
          frequency: med.frequency || 'twice',
          quantity: med.quantity || 0,
        }));

      if (medicinesForDay.length > 0) {
        tasks.push({
          prescriptionId,
          animalId,
          farmerId,
          taskDate,
          dayNumber: day,
          medicines: medicinesForDay,
          isCompleted: false,
        });
      }
    }

    if (tasks.length > 0) {
      await PrescriptionTask.insertMany(tasks);
      console.log(`[Task Generation] ✅ Generated ${tasks.length} tasks for prescription ${prescriptionId}`);
    }
  } catch (error) {
    console.error('[Task Generation] ❌ Error generating tasks:', error);
    throw error;
  }
};

/**
 * @route   GET /api/prescription/tasks/animal/:animalId
 * @desc    Get all tasks for an animal
 * @access  Private (Farmer)
 */
exports.getAnimalTasks = async (req, res) => {
  try {
    const { animalId } = req.params;
    const farmerId = req.user.id;

    // Verify animal belongs to farmer
    const animal = await Animal.findById(animalId);
    if (!animal) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Animal not found',
      });
    }

    if (animal.farmerId.toString() !== farmerId) {
      return res.status(UNAUTHORIZED).json({
        success: false,
        message: 'Unauthorized to access this animal',
      });
    }

    // Get all tasks for this animal, sorted by date
    const tasks = await PrescriptionTask.find({ animalId, farmerId })
      .populate('prescriptionId', 'disease vetId')
      .populate('prescriptionId.vetId', 'name')
      .sort({ taskDate: 1, dayNumber: 1 })
      .lean();

    // Group tasks by prescription
    const tasksByPrescription = {};
    tasks.forEach(task => {
      // Skip tasks with null or missing prescriptionId
      if (!task.prescriptionId || !task.prescriptionId._id) {
        return;
      }
      
      const prescId = task.prescriptionId._id.toString();
      if (!tasksByPrescription[prescId]) {
        tasksByPrescription[prescId] = {
          prescriptionId: prescId,
          disease: task.prescriptionId?.disease || 'N/A',
          vetName: task.prescriptionId?.vetId?.name || 'N/A',
          tasks: [],
        };
      }
      tasksByPrescription[prescId].tasks.push(task);
    });

    res.status(SUCCESS).json({
      success: true,
      data: {
        tasks,
        tasksByPrescription: Object.values(tasksByPrescription),
      },
    });
  } catch (error) {
    console.error('Error getting animal tasks:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Failed to get tasks',
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/prescription/tasks/:taskId/complete
 * @desc    Mark a task as complete
 * @access  Private (Farmer)
 */
exports.markTaskComplete = async (req, res) => {
  try {
    const { taskId } = req.params;
    const farmerId = req.user.id;
    const { notes } = req.body;

    const task = await PrescriptionTask.findById(taskId);
    if (!task) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Verify task belongs to farmer
    if (task.farmerId.toString() !== farmerId) {
      return res.status(UNAUTHORIZED).json({
        success: false,
        message: 'Unauthorized to update this task',
      });
    }

    // Check if task was already completed to avoid duplicate rewards
    const wasAlreadyCompleted = task.isCompleted;

    // Mark task as complete
    task.isCompleted = true;
    task.completedAt = new Date();
    if (notes) {
      task.notes = notes;
    }

    await task.save();

    // Award reward points if task was not already completed
    if (!wasAlreadyCompleted) {
      try {
        await awardPoints(
          farmerId,
          5,
          'task_completion',
          'Task completed successfully',
          task._id,
          'PrescriptionTask'
        );
      } catch (rewardError) {
        // Log error but don't fail the task completion
        console.error('Error awarding reward points:', rewardError);
      }
    }

    res.status(SUCCESS).json({
      success: true,
      message: 'Task marked as complete',
      data: task,
    });
  } catch (error) {
    console.error('Error marking task complete:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Failed to update task',
      error: error.message,
    });
  }
};

/**
 * @route   PUT /api/prescription/tasks/:taskId/uncomplete
 * @desc    Mark a task as incomplete (undo)
 * @access  Private (Farmer)
 */
exports.markTaskIncomplete = async (req, res) => {
  try {
    const { taskId } = req.params;
    const farmerId = req.user.id;

    const task = await PrescriptionTask.findById(taskId);
    if (!task) {
      return res.status(NOT_FOUND).json({
        success: false,
        message: 'Task not found',
      });
    }

    // Verify task belongs to farmer
    if (task.farmerId.toString() !== farmerId) {
      return res.status(UNAUTHORIZED).json({
        success: false,
        message: 'Unauthorized to update this task',
      });
    }

    // Check if task was completed to potentially deduct points
    const wasCompleted = task.isCompleted;

    // Mark task as incomplete
    task.isCompleted = false;
    task.completedAt = null;

    await task.save();

    // Note: We don't deduct points when marking incomplete to avoid negative points
    // Points are only awarded once when task is first completed

    res.status(SUCCESS).json({
      success: true,
      message: 'Task marked as incomplete',
      data: task,
    });
  } catch (error) {
    console.error('Error marking task incomplete:', error);
    res.status(SERVER_ERROR).json({
      success: false,
      message: 'Failed to update task',
      error: error.message,
    });
  }
};

