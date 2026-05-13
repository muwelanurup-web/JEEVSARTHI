const Animal = require('../models/Animal');
const Treatment = require('../models/Treatment');
const Alert = require('../models/Alert');
const LabTest = require('../models/LabTest');
const FarmerProfile = require('../models/FarmerProfile');
const User = require('../models/User');
const Prescription = require('../models/Prescription');
const PrescriptionTask = require('../models/PrescriptionTask');
const { generateQRCode, generateQRURL } = require('../utils/generateQR');
const { generateHash } = require('../config/blockchain');

/**
 * Generate Pashu Aadhaar ID
 */
const generatePashuAadhaarId = () => {
  const randomDigits = Math.floor(100000 + Math.random() * 900000); // 6 digit random number
  return `PASHU-${randomDigits}`;
};

/**
 * Calculate age from date of birth
 */
const calculateAge = (dateOfBirth) => {
  if (!dateOfBirth) return null;
  const today = new Date();
  const birthDate = new Date(dateOfBirth);
  let years = today.getFullYear() - birthDate.getFullYear();
  const months = today.getMonth() - birthDate.getMonth();
  
  if (months < 0 || (months === 0 && today.getDate() < birthDate.getDate())) {
    years--;
  }
  
  const totalMonths = (today.getFullYear() - birthDate.getFullYear()) * 12 + 
                      (today.getMonth() - birthDate.getMonth());
  
  if (totalMonths < 12) {
    return { age: totalMonths, ageUnit: 'months' };
  }
  return { age: years, ageUnit: 'years' };
};

/**
 * Register new animal
 */
const registerAnimal = async (farmerId, animalData) => {
  // Generate Pashu Aadhaar ID if not provided
  if (!animalData.pashuAadhaarId) {
    let pashuAadhaarId;
    let isUnique = false;
    while (!isUnique) {
      pashuAadhaarId = generatePashuAadhaarId();
      const existing = await Animal.findOne({ pashuAadhaarId });
      if (!existing) {
        isUnique = true;
      }
    }
    animalData.pashuAadhaarId = pashuAadhaarId;
  }

  // Calculate age from date of birth if provided
  if (animalData.dateOfBirth && !animalData.age) {
    const ageData = calculateAge(animalData.dateOfBirth);
    if (ageData) {
      animalData.age = ageData.age;
      animalData.ageUnit = ageData.ageUnit;
    }
  }

  // Generate tagId if not provided (use Pashu Aadhaar ID as default)
  if (!animalData.tagId && animalData.pashuAadhaarId) {
    animalData.tagId = animalData.pashuAadhaarId;
  }

  // Generate QR code URL
  const { generateQRToken } = require('../utils/hmac');
  const BASE_URL = process.env.BASE_URL || process.env.FRONTEND_URL || 'http://localhost:3000';
  const token = generateQRToken(animalData.tagId || animalData.pashuAadhaarId);
  animalData.qrCodeUrl = `${BASE_URL}/scan?tagId=${animalData.tagId || animalData.pashuAadhaarId}&token=${token}`;

  const animal = await Animal.create({
    ...animalData,
    farmerId,
  });

  // Generate QR code (will auto-detect network IP if FRONTEND_URL not set)
  const qrData = generateQRURL(
    process.env.FRONTEND_URL, // Pass undefined to auto-detect network IP
    'verify',
    animal.pashuAadhaarId
  );
  
  // Log QR code URL for debugging (first animal only)
  if (process.env.NODE_ENV !== 'production') {
    console.log(`📱 QR Code URL: ${qrData}`);
    console.log(`💡 To scan from mobile, ensure your phone is on the same network and use this URL`);
  }
  
  const qrCode = await generateQRCode(qrData);

  animal.qrCode = qrCode;
  await animal.save();

  return {
    success: true,
    message: 'Animal registered successfully',
    data: animal,
  };
};

/**
 * Get farmer's animals
 */
const getFarmerAnimals = async (farmerId) => {
  const animals = await Animal.find({ farmerId, isActive: true })
    .populate('farmerId', 'name email')
    .sort({ createdAt: -1 })
    .lean(); // Use lean() for better performance

  // Ensure QR codes are included in response
  // If QR code is missing, we'll note it but won't generate here (to avoid performance issues)
  const animalsWithQR = animals.map(animal => {
    // Log if QR code is missing for debugging
    if (!animal.qrCode && !animal.qrCodeUrl) {
      console.log(`⚠️ Animal ${animal.pashuAadhaarId} missing QR code`);
    }
    return animal;
  });

  return {
    success: true,
    data: animalsWithQR,
  };
};

/**
 * Update farmer's animal
 */
const updateAnimal = async (animalId, farmerId, updateData) => {
  const animal = await Animal.findOne({ _id: animalId, farmerId, isActive: true });
  
  if (!animal) {
    return {
      success: false,
      message: 'Animal not found or you do not have permission to update it',
    };
  }

  // Update allowed fields
  const allowedFields = ['frontPhoto', 'fullBodyPhoto', 'weight', 'healthStatus', 'notes'];
  allowedFields.forEach(field => {
    if (updateData[field] !== undefined) {
      animal[field] = updateData[field];
    }
  });

  await animal.save();

  return {
    success: true,
    message: 'Animal updated successfully',
    data: animal,
  };
};

/**
 * Delete farmer's animal
 */
const deleteAnimal = async (animalId, farmerId) => {
  const animal = await Animal.findOne({ _id: animalId, farmerId });
  
  if (!animal) {
    return {
      success: false,
      message: 'Animal not found or you do not have permission to delete it',
    };
  }

  // Soft delete - set isActive to false
  animal.isActive = false;
  await animal.save();

  return {
    success: true,
    message: 'Animal deleted successfully',
    data: animal,
  };
};

/**
 * Get animal by Pashu Aadhaar ID (public access for QR scanning)
 */
const getAnimalByPashuAadhaarId = async (pashuAadhaarId) => {
  const animal = await Animal.findOne({ pashuAadhaarId, isActive: true })
    .populate('farmerId', 'name email phone');

  if (!animal) {
    return {
      success: false,
      message: 'Animal not found',
    };
  }

  return {
    success: true,
    data: animal,
  };
};

/**
 * Get farmer by Aadhaar number (for vet prescription)
 */
const getFarmerByAadhaar = async (aadhaarNumber) => {
  try {
    // Remove any formatting from Aadhaar number
    const cleanAadhaar = aadhaarNumber.replace(/\D/g, '');
    
    if (cleanAadhaar.length !== 12) {
      return {
        success: false,
        message: 'Invalid Aadhaar number. Must be 12 digits.',
      };
    }

    const profile = await FarmerProfile.findOne({ aadhaarNumber: cleanAadhaar })
      .populate('farmerId', 'name email phone');

    if (!profile) {
      return {
        success: false,
        message: 'Farmer not found with this Aadhaar number',
      };
    }

    // Get farmer's animals (include weight for dosage calculation)
    const animals = await Animal.find({ 
      farmerId: profile.farmerId._id, 
      isActive: true 
    }).select('animalName species breed pashuAadhaarId dateOfBirth weight weightUnit age ageUnit gender tagId');

    return {
      success: true,
      data: {
        farmer: {
          _id: profile.farmerId._id,
          name: profile.farmerId.name || profile.fullName,
          email: profile.farmerId.email,
          phone: profile.farmerId.phone || profile.mobileNumber,
          aadhaarNumber: profile.aadhaarNumber,
        },
        animals: animals,
      },
    };
  } catch (error) {
    console.error('Error getting farmer by Aadhaar:', error);
    return {
      success: false,
      message: 'Error fetching farmer data',
      error: error.message,
    };
  }
};

/**
 * Get farmer by Aadhaar or Mobile number
 */
const getFarmerByAadhaarOrMobile = async (aadhaarOrMobile) => {
  try {
    // Remove any formatting (spaces, dashes, etc.)
    const cleanValue = aadhaarOrMobile.replace(/\D/g, '');
    
    if (cleanValue.length < 10) {
      return {
        success: false,
        message: 'Please enter a valid Aadhaar number (12 digits) or mobile number (10 digits).',
      };
    }

    let profile = null;
    let farmerId = null;
    
    // Check if it's Aadhaar (12 digits) or Mobile (10 digits)
    if (cleanValue.length === 12) {
      // Search by Aadhaar
      // Try exact match first
      profile = await FarmerProfile.findOne({ aadhaarNumber: cleanValue })
        .populate('farmerId', 'name email phone');
      
      // If not found, try regex search (in case there's formatting in DB)
      if (!profile) {
        profile = await FarmerProfile.findOne({
          $expr: {
            $eq: [
              { $replaceAll: { input: { $ifNull: ['$aadhaarNumber', ''] }, find: ' ', replace: '' } },
              cleanValue
            ]
          }
        }).populate('farmerId', 'name email phone');
      }
      
      if (profile) {
        farmerId = profile.farmerId?._id || profile.farmerId;
      }
    } else if (cleanValue.length === 10) {
      // Search by Mobile - try multiple approaches
      // 1. Search in User.phone (exact match and with country code variations)
      const phoneVariations = [
        cleanValue,
        `+91${cleanValue}`,
        `91${cleanValue}`,
        `0${cleanValue}` // Some systems store with leading 0
      ];
      
      const user = await User.findOne({ 
        $or: phoneVariations.map(phone => ({ phone })),
        role: 'farmer' 
      });
      
      if (user) {
        profile = await FarmerProfile.findOne({ farmerId: user._id })
          .populate('farmerId', 'name email phone');
        farmerId = user._id;
      }
      
      // 2. If not found, search in FarmerProfile.mobileNumber
      if (!profile) {
        // Try exact match first
        profile = await FarmerProfile.findOne({ mobileNumber: cleanValue })
          .populate('farmerId', 'name email phone');
        
        // Try with country code variations
        if (!profile) {
          for (const phoneVar of phoneVariations) {
            profile = await FarmerProfile.findOne({ mobileNumber: phoneVar })
              .populate('farmerId', 'name email phone');
            if (profile) break;
          }
        }
        
        // Try regex to find mobile numbers ending with the 10 digits (last resort)
        if (!profile) {
          try {
            profile = await FarmerProfile.findOne({
              $or: [
                { mobileNumber: { $regex: cleanValue + '$' } }
              ]
            }).populate('farmerId', 'name email phone');
          } catch (regexError) {
            console.log('Regex search failed, trying alternative approach');
          }
        }
        
        if (profile) {
          farmerId = profile.farmerId?._id || profile.farmerId;
        }
      }
    } else {
      return {
        success: false,
        message: 'Please enter a valid Aadhaar number (12 digits) or mobile number (10 digits).',
      };
    }

    if (!profile || !farmerId) {
      console.log(`Farmer search failed for: ${cleanValue} (length: ${cleanValue.length})`);
      return {
        success: false,
        message: 'Farmer not found. Please check the Aadhaar/Mobile number.',
      };
    }
    
    console.log(`Farmer found: ${profile.farmerId?.name || profile.fullName}, ID: ${farmerId}`);

    // Ensure farmerId is populated
    if (!profile.farmerId) {
      profile = await FarmerProfile.findById(profile._id)
        .populate('farmerId', 'name email phone');
    }

    // Get farmer's animals (include weight for dosage calculation)
    const animals = await Animal.find({ 
      farmerId: farmerId, 
      isActive: true 
    }).select('animalName species breed pashuAadhaarId dateOfBirth tagId _id weight weightUnit age ageUnit gender');

    return {
      success: true,
      data: {
        farmer: {
          _id: farmerId,
          name: profile.farmerId?.name || profile.fullName || '',
          email: profile.farmerId?.email || '',
          phone: profile.farmerId?.phone || profile.mobileNumber || '',
          aadhaarNumber: profile.aadhaarNumber || '',
        },
        animals: animals || [],
      },
    };
  } catch (error) {
    console.error('Error getting farmer by Aadhaar/Mobile:', error);
    return {
      success: false,
      message: 'Error fetching farmer data',
      error: error.message,
    };
  }
};

/**
 * Get farmer dashboard stats
 */
const getFarmerDashboard = async (farmerId) => {
  // Get animals count
  const totalAnimals = await Animal.countDocuments({ farmerId, isActive: true });

  // Get active treatments (both active and pending status)
  const activeTreatments = await Treatment.countDocuments({
    farmerId,
    status: { $in: ['active', 'pending'] },
  });

  // Get active prescriptions (PENDING status - not yet dispensed)
  const activePrescriptions = await Prescription.countDocuments({
    farmerId,
    status: 'PENDING',
  });

  // Get pending withdrawals - count unique animals with active withdrawal periods
  // This includes both treatments and prescription alerts
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  // Get unique animals with active withdrawal from treatments
  const treatmentsWithWithdrawal = await Treatment.find({
    farmerId,
    withdrawalEndDate: { $gte: today },
    status: { $in: ['active', 'pending'] },
  }).select('animalId').lean();
  
  const animalIdsFromTreatments = new Set(
    treatmentsWithWithdrawal.map(t => t.animalId?.toString() || t.animalId).filter(Boolean)
  );
  
  // Get unique animals with active withdrawal from prescription alerts
  const withdrawalAlerts = await Alert.find({
    farmerId,
    'metadata.withdrawalEndDate': { $exists: true, $gte: today },
    $or: [
      { type: 'warning' },
      { title: { $regex: 'withdrawal', $options: 'i' } },
      { prescriptionId: { $exists: true } }
    ]
  }).select('animalId metadata.withdrawalEndDate').lean();
  
  const animalIdsFromAlerts = new Set();
  withdrawalAlerts.forEach(alert => {
    const withdrawalDate = alert.metadata?.withdrawalEndDate;
    if (withdrawalDate) {
      const endDate = new Date(withdrawalDate);
      endDate.setHours(0, 0, 0, 0);
      if (endDate >= today && alert.animalId) {
        animalIdsFromAlerts.add(alert.animalId.toString());
      }
    }
  });
  
  // Combine both sets to get unique animal count
  const allAnimalIds = new Set([...animalIdsFromTreatments, ...animalIdsFromAlerts]);
  const pendingWithdrawals = allAnimalIds.size;

  // Get unread alerts
  const unreadAlerts = await Alert.countDocuments({
    farmerId,
    readStatus: false,
  });

  // Get MRL compliance (from lab tests)
  const totalTests = await LabTest.countDocuments({ farmerId });
  const passedTests = await LabTest.countDocuments({
    farmerId,
    status: 'pass',
  });
  const complianceRate = totalTests > 0 ? (passedTests / totalTests) * 100 : 100;

  // Get pending tasks count - count unique animals with pending tasks
  // If an animal has at least one incomplete task, count it as 1
  const pendingTaskAnimals = await PrescriptionTask.distinct('animalId', {
    farmerId,
    isCompleted: false,
  });
  const pendingTasks = pendingTaskAnimals.length;

  // Get AMU usage (last 30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const treatments = await Treatment.find({
    farmerId,
    dateGiven: { $gte: thirtyDaysAgo },
  }).select('medicine dosage dateGiven drugType');

  // Calculate daily AMU usage
  const dailyUsage = {};
  treatments.forEach((treatment) => {
    const date = new Date(treatment.dateGiven).toISOString().split('T')[0];
    if (!dailyUsage[date]) {
      dailyUsage[date] = 0;
    }
    dailyUsage[date] += treatment.dosage || 0;
  });

  // Get drug distribution
  const drugDistribution = {};
  treatments.forEach((treatment) => {
    const drug = treatment.drugType || 'other';
    drugDistribution[drug] = (drugDistribution[drug] || 0) + 1;
  });

  return {
    success: true,
    data: {
      stats: {
        totalAnimals,
        activeTreatments,
        activePrescriptions,
        pendingWithdrawals,
        unreadAlerts,
        complianceRate: Math.round(complianceRate),
        pendingTasks,
      },
      dailyUsage,
      drugDistribution,
    },
  };
};

/**
 * Get farmer alerts
 */
const getFarmerAlerts = async (farmerId, filters = {}) => {
  const query = { farmerId };

  if (filters.type) {
    query.type = filters.type;
  }

  if (filters.readStatus !== undefined) {
    query.readStatus = filters.readStatus === 'true';
  }

  // Populate all necessary data for alert detail page
  const alerts = await Alert.find(query)
    .populate('animalId', 'pashuAadhaarId animalName species breed gender dateOfBirth age ageUnit weight weightUnit tagId earTagNumber rfidNumber')
    .populate('prescriptionId', 'medicines disease symptoms diagnosis notes vetId createdAt')
    .populate({
      path: 'prescriptionId',
      populate: {
        path: 'vetId',
        select: 'name email phone'
      }
    })
    .populate('treatmentId', 'medicine dosage dosageUnit frequency duration dateGiven withdrawalPeriod')
    .populate('farmerId', 'name email phone')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean(); // Use lean() for better performance

  return {
    success: true,
    data: alerts,
  };
};

/**
 * Mark alert as read
 */
const markAlertAsRead = async (alertId, farmerId) => {
  const alert = await Alert.findOne({ _id: alertId, farmerId });

  if (!alert) {
    throw new Error('Alert not found');
  }

  alert.readStatus = true;
  alert.readAt = new Date();
  await alert.save();

  return {
    success: true,
    message: 'Alert marked as read',
    data: alert,
  };
};

/**
 * Delete alert
 */
const deleteAlert = async (alertId, farmerId) => {
  const alert = await Alert.findOneAndDelete({ _id: alertId, farmerId });

  if (!alert) {
    return {
      success: false,
      message: 'Alert not found',
    };
  }

  return {
    success: true,
    message: 'Alert deleted successfully',
  };
};

/**
 * Get farmer profile
 */
const getFarmerProfile = async (farmerId) => {
  let profile = await FarmerProfile.findOne({ farmerId }).populate('farmerId', 'name email phone farmerId');

  // If profile doesn't exist, create a default one
  if (!profile) {
    const user = await User.findById(farmerId);
    profile = await FarmerProfile.create({
      farmerId,
      fullName: user?.name || '',
      mobileNumber: user?.phone || '',
    });
  }

  // Get total animals count
  const totalAnimals = await Animal.countDocuments({ farmerId, isActive: true });

  // Calculate AMU compliance score from treatments and lab tests
  const treatments = await Treatment.find({ farmerId });
  const labTests = await LabTest.find({ farmerId });
  
  let complianceScore = 100;
  if (labTests.length > 0) {
    const passedTests = labTests.filter(test => test.status === 'pass').length;
    complianceScore = Math.round((passedTests / labTests.length) * 100);
  }

  // Get violations history from alerts
  const alerts = await Alert.find({ farmerId });
  const violationsHistory = {
    safe: alerts.filter(a => a.type === 'safe').length,
    warning: alerts.filter(a => a.type === 'warning').length,
    violation: alerts.filter(a => a.type === 'violation').length,
  };

  // Get user email and farmerId string (for QR payload)
  const user = await User.findById(farmerId).select('email farmerId');

  // Ensure master QR exists for this farmer profile
  if (!profile.masterQrCode) {
    try {
      const masterPayload = {
        farmer_id: user?.farmerId || farmerId.toString(),
        type: 'farmer_card',
      };
      const qrData = JSON.stringify(masterPayload);
      const masterQr = await generateQRCode(qrData);
      profile.masterQrCode = masterQr;
      await profile.save();
    } catch (qrError) {
      console.error('Error generating farmer master QR:', qrError);
    }
  }

  return {
    success: true,
    data: {
      ...profile.toObject(),
      email: user?.email || '',
      totalAnimals,
      amuComplianceScore: complianceScore,
      violationsHistory,
    },
  };
};

/**
 * Update farmer profile
 */
const updateFarmerProfile = async (farmerId, profileData) => {
  // Remove fields that shouldn't be updated directly (computed fields)
  const { 
    totalAnimals, 
    amuComplianceScore, 
    violationsHistory,
    email, // Email will be updated in User model separately
    ...updateData 
  } = profileData;

  // Clean up empty strings and convert to undefined for optional fields
  // Keep aadhaarNumber even if empty string (user might want to clear it)
  // For photos, only update if a non-empty value is provided (to avoid overwriting with empty string)
  Object.keys(updateData).forEach(key => {
    if (updateData[key] === '' && key !== 'aadhaarNumber') {
      if (key === 'profilePhoto' || key === 'farmPhoto') {
        // Don't update photos if empty string is sent (preserve existing)
        delete updateData[key];
      } else {
        updateData[key] = undefined;
      }
    }
  });

  // Update or create profile
  let profile = await FarmerProfile.findOne({ farmerId });

  if (profile) {
    // Update existing profile - only update provided fields
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        profile[key] = updateData[key];
      }
    });
    await profile.save();
  } else {
    // Create new profile - filter out undefined values
    const profileToCreate = {};
    Object.keys(updateData).forEach(key => {
      if (updateData[key] !== undefined) {
        profileToCreate[key] = updateData[key];
      }
    });
    profile = await FarmerProfile.create({
      farmerId,
      ...profileToCreate,
    });
  }

  // Also update user's name, phone, and email if provided
  if (updateData.fullName || updateData.mobileNumber || email) {
    const user = await User.findById(farmerId);
    if (user) {
      if (updateData.fullName) user.name = updateData.fullName;
      if (updateData.mobileNumber) user.phone = updateData.mobileNumber;
      if (email && email.trim()) {
        // Validate email format
        const emailRegex = /^\S+@\S+\.\S+$/;
        if (!emailRegex.test(email.trim())) {
          throw new Error('Please enter a valid email address');
        }
        // Check if email is already taken by another user
        const existingUser = await User.findOne({ 
          email: email.trim().toLowerCase(),
          _id: { $ne: farmerId }
        });
        if (existingUser) {
          throw new Error('This email is already registered with another account');
        }
        user.email = email.trim().toLowerCase();
      }
      await user.save();
    }
  }

  // Return updated profile
  const updatedProfile = await FarmerProfile.findOne({ farmerId });
  
  return {
    success: true,
    message: 'Profile updated successfully',
    data: updatedProfile,
  };
};

/**
 * Get MRL Usage Overview
 */
const getMRLOverview = async (farmerId) => {
  try {
    // Get all lab tests
    const tests = await LabTest.find({ farmerId })
      .populate('animalId', 'pashuAadhaarId animalName species tagId')
      .sort({ testDate: -1 })
      .lean();

    // Get all treatments for withdrawal calculation (include completed ones too for history)
    const treatments = await Treatment.find({
      farmerId,
      $or: [
        { status: 'active', withdrawalEndDate: { $gte: new Date() } },
        { status: 'active', withdrawalEndDate: { $lt: new Date() } }, // Recently completed
      ],
    })
      .populate('animalId', 'pashuAadhaarId animalName tagId')
      .sort({ withdrawalEndDate: 1 })
      .lean();

  // Calculate stats
  const totalTests = tests.length;
  const passedTests = tests.filter((t) => t.status === 'pass').length;
  const failedTests = tests.filter((t) => t.status === 'fail').length;
  const passPercentage = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : 100;
  const failPercentage = totalTests > 0 ? Math.round((failedTests / totalTests) * 100) : 0;

  // Calculate average withdrawal days remaining
  let totalWithdrawalDays = 0;
  let activeWithdrawals = 0;
  treatments.forEach((treatment) => {
    const daysRemaining = Math.ceil(
      (new Date(treatment.withdrawalEndDate) - new Date()) / (1000 * 60 * 60 * 24)
    );
    if (daysRemaining > 0) {
      totalWithdrawalDays += daysRemaining;
      activeWithdrawals++;
    }
  });
  const avgWithdrawalDays = activeWithdrawals > 0 
    ? (totalWithdrawalDays / activeWithdrawals).toFixed(1) 
    : 0;

  // Get drug-wise distribution from tests
  const drugDistribution = {};
  tests.forEach((test) => {
    const drug = test.medicineTested;
    if (!drugDistribution[drug]) {
      drugDistribution[drug] = { total: 0, passed: 0, failed: 0 };
    }
    drugDistribution[drug].total++;
    if (test.status === 'pass') {
      drugDistribution[drug].passed++;
    } else {
      drugDistribution[drug].failed++;
    }
  });

    // Get last 6 tests for trend (or all if less than 6)
    const last6Tests = tests.slice(0, 6).reverse();

    // Calculate AI Risk Prediction (simple algorithm)
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const recentFailures = tests.filter(
      (t) => t.status === 'fail' && new Date(t.testDate) > thirtyDaysAgo
    ).length;
    const recentTests = tests.filter(
      (t) => new Date(t.testDate) > thirtyDaysAgo
    ).length;
    const recentFailureRate = recentTests > 0 ? (recentFailures / recentTests) * 100 : 0;
    
    // Risk score calculation (more nuanced)
    let riskScore = 20; // Default low risk
    if (recentFailureRate > 50) riskScore = 85;
    else if (recentFailureRate > 30) riskScore = 65;
    else if (recentFailureRate > 10) riskScore = 45;
    else if (recentFailureRate > 0) riskScore = 30;
    
    // Add withdrawal period risk
    const activeWithdrawalsNearEnd = treatments.filter((t) => {
      const daysRemaining = Math.ceil(
        (new Date(t.withdrawalEndDate) - new Date()) / (1000 * 60 * 60 * 24)
      );
      return daysRemaining > 0 && daysRemaining <= 2;
    }).length;
    
    if (activeWithdrawalsNearEnd > 0) {
      riskScore = Math.min(100, riskScore + (activeWithdrawalsNearEnd * 5));
    }

    // Get most problematic drug
    let mostProblematicDrug = null;
    let maxFailures = 0;
    Object.entries(drugDistribution).forEach(([drug, data]) => {
      if (data.failed > maxFailures) {
        maxFailures = data.failed;
        mostProblematicDrug = drug;
      }
    });

    // Generate recommendation
    let recommendation = '✅ All MRL levels are within safe limits. Continue following proper withdrawal periods.';
    if (mostProblematicDrug && maxFailures > 0) {
      recommendation = `⚠️ Reduce ${mostProblematicDrug} usage. ${maxFailures} test(s) failed. Consider alternative medications and ensure proper withdrawal periods.`;
    } else if (recentFailureRate > 10) {
      recommendation = '⚠️ Monitor MRL levels closely. Some recent tests are showing elevated values. Review treatment protocols.';
    } else if (activeWithdrawalsNearEnd > 0) {
      recommendation = `⚠️ ${activeWithdrawalsNearEnd} animal(s) have withdrawal periods ending soon. Do not sell milk/meat until withdrawal period completes.`;
    } else if (recentFailureRate > 0 && recentFailureRate <= 10) {
      recommendation = '✅ MRL compliance is good. Minor issues detected. Continue monitoring.';
    }

    return {
      success: true,
      data: {
        stats: {
          totalTests,
          passPercentage,
          failPercentage,
          avgWithdrawalDays: parseFloat(avgWithdrawalDays),
        },
        tests: tests.map((test) => ({
          ...test,
          _id: test._id.toString(),
          animalId: test.animalId ? {
            ...test.animalId,
            _id: test.animalId._id.toString(),
          } : null,
        })),
        treatments: treatments.map((treatment) => ({
          ...treatment,
          _id: treatment._id.toString(),
          animalId: treatment.animalId ? {
            ...treatment.animalId,
            _id: treatment.animalId._id.toString(),
          } : null,
        })),
        drugDistribution,
        trendData: last6Tests.length > 0
          ? last6Tests.map((test) => ({
              date: new Date(test.testDate).toLocaleDateString('en-IN', {
                month: 'short',
                day: 'numeric',
              }),
              mrlValue: test.mrlValue,
              status: test.status,
              drug: test.medicineTested,
            }))
          : [
              {
                date: new Date().toLocaleDateString('en-IN', { month: 'short', day: 'numeric' }),
                mrlValue: 0,
                status: 'pass',
                drug: 'No tests',
              },
            ],
        aiPrediction: {
          riskScore: Math.round(riskScore),
          riskLevel: riskScore >= 70 ? 'High' : riskScore >= 40 ? 'Medium' : 'Low',
          recommendation,
        },
      },
    };
  } catch (error) {
    console.error('Error in getMRLOverview:', error);
    throw new Error('Failed to fetch MRL overview data');
  }
};

module.exports = {
  registerAnimal,
  getFarmerAnimals,
  updateAnimal,
  deleteAnimal,
  getAnimalByPashuAadhaarId,
  getFarmerByAadhaar,
  getFarmerByAadhaarOrMobile,
  getFarmerDashboard,
  getFarmerAlerts,
  markAlertAsRead,
  deleteAlert,
  getFarmerProfile,
  updateFarmerProfile,
  getMRLOverview,
};

