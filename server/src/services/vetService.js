const VetProfile = require('../models/Vet');
const User = require('../models/User');
const Consultation = require('../models/Consultation');
const Animal = require('../models/Animal');
const FarmerProfile = require('../models/FarmerProfile');

/**
 * Create or update vet profile
 */
const createOrUpdateProfile = async (vetId, profileData) => {
  // Check if profile exists
  let profile = await VetProfile.findOne({ vetId });

  // Validate registration number uniqueness (if updating)
  if (profileData.registrationNumber && profile) {
    const existingWithReg = await VetProfile.findOne({
      registrationNumber: profileData.registrationNumber,
      vetId: { $ne: vetId },
    });
    if (existingWithReg) {
      throw new Error('Registration number already exists');
    }
  }

  if (profile) {
    // Update existing profile
    // Remove location fields and email from profileData (they go to User model)
    const { state, district, village, pincode, email, ...profileUpdateData } = profileData;
    Object.assign(profile, profileUpdateData);
    await profile.save();
    
    // Update User model with state, district, village, pincode, email if provided
    const userUpdateData = {};
    if (state) userUpdateData.state = state;
    if (district) userUpdateData.district = district;
    if (village) userUpdateData.village = village;
    if (pincode) userUpdateData.pincode = pincode;
    if (email && email.trim()) {
      // Validate email format
      const emailRegex = /^\S+@\S+\.\S+$/;
      if (!emailRegex.test(email.trim())) {
        throw new Error('Please enter a valid email address');
      }
      // Check if email is already taken by another user
      const existingUser = await User.findOne({ 
        email: email.trim().toLowerCase(),
        _id: { $ne: vetId }
      });
      if (existingUser) {
        throw new Error('This email is already registered with another account');
      }
      userUpdateData.email = email.trim().toLowerCase();
    }
    
    if (Object.keys(userUpdateData).length > 0) {
      await User.findByIdAndUpdate(vetId, userUpdateData);
    }
    
    return {
      success: true,
      message: 'Profile updated successfully',
      data: profile,
    };
  } else {
    // Create new profile
    // Check registration number uniqueness
    const existingWithReg = await VetProfile.findOne({
      registrationNumber: profileData.registrationNumber,
    });
    if (existingWithReg) {
      throw new Error('Registration number already exists');
    }

    profile = await VetProfile.create({
      ...profileData,
      vetId,
    });

    // Update User model with location if provided
    if (profileData.location && profileData.location.coordinates) {
      await User.findByIdAndUpdate(vetId, {
        location: {
          type: 'Point',
          coordinates: profileData.location.coordinates,
        },
      });
    }
    
    // Update User model with state, district, village, pincode, email if provided
    const userUpdateData = {};
    if (profileData.state) userUpdateData.state = profileData.state;
    if (profileData.district) userUpdateData.district = profileData.district;
    if (profileData.village) userUpdateData.village = profileData.village;
    if (profileData.pincode) userUpdateData.pincode = profileData.pincode;
    if (profileData.email && profileData.email.trim()) {
      // Validate email format
      const emailRegex = /^\S+@\S+\.\S+$/;
      if (!emailRegex.test(profileData.email.trim())) {
        throw new Error('Please enter a valid email address');
      }
      // Check if email is already taken by another user
      const existingUser = await User.findOne({ 
        email: profileData.email.trim().toLowerCase(),
        _id: { $ne: vetId }
      });
      if (existingUser) {
        throw new Error('This email is already registered with another account');
      }
      userUpdateData.email = profileData.email.trim().toLowerCase();
    }
    
    if (Object.keys(userUpdateData).length > 0) {
      await User.findByIdAndUpdate(vetId, userUpdateData);
    }

    return {
      success: true,
      message: 'Profile created successfully',
      data: profile,
    };
  }
};

/**
 * Get vet profile
 */
const getProfile = async (vetId) => {
  let profile = await VetProfile.findOne({ vetId }).populate('vetId', 'name email phone avatar');

  // If profile doesn't exist, create a default one (similar to farmer profile)
  if (!profile) {
    const user = await User.findById(vetId);
    if (!user) {
      return {
        success: false,
        message: 'User not found',
      };
    }
    
    // Prepare default vet profile data
    // Use user's email if valid, otherwise create a temporary one
    let email = user.email;
    if (!email || email.includes('@jeevsarthi.did')) {
      // Create a valid temporary email
      const userId = user.farmerId || user._id.toString().slice(-8);
      email = `vet${userId}@jeevsarthi.vet`;
    }
    
    // Use user's phone if valid (must be 10-digit Indian mobile starting with 6-9)
    let mobile = user.phone;
    if (!mobile || !/^[6-9]\d{9}$/.test(mobile.replace(/\D/g, ''))) {
      // If phone is not valid, use a placeholder that matches the regex
      // This is a fallback - ideally user should have a valid phone from signup
      mobile = '6000000000'; // Valid format but placeholder
    } else {
      // Clean phone number (remove any non-digits)
      mobile = mobile.replace(/\D/g, '');
    }
    
    try {
      // Generate a unique registration number (temporary, user should update it)
      const userId = user.farmerId || user._id.toString().slice(-8);
      const registrationNumber = `TEMP-${userId.toUpperCase()}`;
      
      // Check if this registration number already exists (unlikely but possible)
      let finalRegNumber = registrationNumber;
      let counter = 1;
      while (await VetProfile.findOne({ registrationNumber: finalRegNumber })) {
        finalRegNumber = `TEMP-${userId.toUpperCase()}-${counter}`;
        counter++;
      }
      
      // Default location coordinates (India center - user should update this)
      // Using approximate center of India: [77.2090, 20.5937] (longitude, latitude)
      const defaultCoordinates = [77.2090, 20.5937];
      
      profile = await VetProfile.create({
        vetId: user._id,
        name: user.name || 'Veterinarian',
        email: email.toLowerCase().trim(),
        mobile: mobile,
        registrationNumber: finalRegNumber,
        clinicName: 'Clinic Name (Please Update)',
        location: {
          type: 'Point',
          coordinates: defaultCoordinates,
        },
      });
    } catch (error) {
      console.error('Error creating default vet profile:', error);
      return {
        success: false,
        message: 'Failed to create profile. Please update your profile with valid information.',
        error: error.message,
      };
    }
  }

  // Get user data for location fields (state, district, village, pincode)
  const user = await User.findById(vetId).select('state district village pincode email');
  
  // Add location fields from User model to profile data
  const profileData = profile.toObject();
  if (user) {
    profileData.state = user.state || '';
    profileData.district = user.district || '';
    profileData.village = user.village || '';
    profileData.pincode = user.pincode || '';
    // Also include email from User if not in profile
    if (!profileData.email && user.email) {
      profileData.email = user.email;
    }
  }

  return {
    success: true,
    data: profileData,
  };
};

/**
 * Search nearby vets
 */
const searchNearbyVets = async (lat, lng, distance = 25000, filters = {}) => {
  if (!lat || !lng) {
    throw new Error('Latitude and longitude are required');
  }

  const query = {
    location: {
      $near: {
        $geometry: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)],
        },
        $maxDistance: parseInt(distance), // in meters
      },
    },
    isVerified: filters.verified !== false, // Default to verified only
  };

  // Add additional filters
  if (filters.isAvailable !== undefined) {
    // This would require checking availability schedule
    // For now, we'll use the User model's isAvailable
  }

  if (filters.languages && filters.languages.length > 0) {
    query.languages = { $in: filters.languages };
  }

  if (filters.minRating) {
    query.rating = { $gte: parseFloat(filters.minRating) };
  }

  const vets = await VetProfile.find(query)
    .populate('vetId', 'name email phone avatar isAvailable onlineStatus')
    .limit(filters.limit || 50)
    .sort({ rating: -1, ratingsCount: -1 });

  // Calculate distance for each vet
  const vetsWithDistance = vets.map((vet) => {
    if (!vet.location || !vet.location.coordinates) {
      return null;
    }

    const [vetLng, vetLat] = vet.location.coordinates;
    const distance = calculateDistance(lat, lng, vetLat, vetLng);

    return {
      ...vet.toObject(),
      distance: Math.round(distance), // in meters
      distanceKm: (distance / 1000).toFixed(2), // in kilometers
    };
  }).filter(Boolean);

  return {
    success: true,
    count: vetsWithDistance.length,
    data: vetsWithDistance,
  };
};

/**
 * Calculate distance between two coordinates (Haversine formula)
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c; // Distance in meters
};

/**
 * Update vet rating
 */
const updateRating = async (vetId, newRating) => {
  const profile = await VetProfile.findOne({ vetId });

  if (!profile) {
    throw new Error('Profile not found');
  }

  // Calculate new average rating
  const totalRating = profile.rating * profile.ratingsCount + newRating;
  const newRatingsCount = profile.ratingsCount + 1;
  const newAverageRating = totalRating / newRatingsCount;

  profile.rating = parseFloat(newAverageRating.toFixed(2));
  profile.ratingsCount = newRatingsCount;
  await profile.save();

  return {
    success: true,
    data: profile,
  };
};

/**
 * Get animals from consultations for a vet
 * Returns unique animals from consultations the vet has been involved in
 */
/**
 * Get animals for a specific farmer (for vet to prescribe)
 */
const getAnimalsByFarmerId = async (farmerId) => {
  try {
    const animals = await Animal.find({ 
      farmerId, 
      isActive: true 
    })
      .populate('farmerId', 'name email aadhaarNumber')
      .sort({ createdAt: -1 })
      .lean();

    return {
      success: true,
      data: animals,
    };
  } catch (error) {
    console.error('Error fetching animals by farmer ID:', error);
    return {
      success: false,
      message: 'Failed to fetch animals',
      error: error.message,
    };
  }
};

const getAnimalsFromConsultations = async (vetId) => {
  try {
    // Get all consultations where this vet is involved
    const consultations = await Consultation.find({
      vetId: vetId,
      animalId: { $exists: true, $ne: null },
    })
      .select('animalId')
      .lean();

    // Extract unique animal IDs
    // Since we're using .lean(), animalId will be an ObjectId or string
    const animalIds = [...new Set(
      consultations
        .map(c => {
          if (!c.animalId) return null;
          // Handle ObjectId (from MongoDB)
          if (c.animalId.toString) {
            return c.animalId.toString();
          }
          // Handle string ID
          if (typeof c.animalId === 'string') {
            return c.animalId;
          }
          return null;
        })
        .filter(Boolean)
    )];

    // If no animal IDs found, return empty array
    if (animalIds.length === 0) {
      return {
        success: true,
        data: [],
        count: 0,
        message: 'No animals found from consultations',
      };
    }

    // Get all unique animals
    const animals = await Animal.find({
      _id: { $in: animalIds },
      isActive: true,
    })
      .populate('farmerId', 'name email phone')
      .select('-__v')
      .lean();

    return {
      success: true,
      data: animals,
      count: animals.length,
    };
  } catch (error) {
    console.error('Error getting animals from consultations:', error);
    return {
      success: false,
      message: 'Error fetching animals',
      error: error.message,
      data: [],
      count: 0,
    };
  }
};

/**
 * Get vet dashboard data
 */
const getVetDashboard = async (vetId) => {
  try {
    // Get vet's location for finding nearby consultations
    const vet = await User.findById(vetId).select('location').lean();
    let vetLat = null;
    let vetLng = null;
    
    if (vet && vet.location && vet.location.coordinates && vet.location.coordinates.length === 2) {
      vetLng = vet.location.coordinates[0];
      vetLat = vet.location.coordinates[1];
    }

    // Get all consultations for this vet (already accepted)
    const consultations = await Consultation.find({ vetId })
      .populate('farmerId', 'name email phone profilePhoto')
      .populate('animalId', 'animalName species breed photo')
      .sort({ createdAt: -1 })
      .lean();

    // Calculate statistics from vet's consultations
    const completedCases = consultations.filter(c => c.status === 'completed').length;
    
    // Count active prescriptions: status PENDING and farmerStatus NOT DONE
    const Prescription = require('../models/Prescription');
    const activePrescriptions = await Prescription.countDocuments({
      vetId,
      status: 'PENDING',
      farmerStatus: { $ne: 'DONE' }, // Exclude prescriptions where farmer marked as done
    });

    // Get incoming consultation requests (pending, not yet accepted by any vet)
    let incomingConsultationRequests = [];
    let incomingConsultationsCount = 0;

    if (vetLat && vetLng) {
      // Get pending consultations that haven't been accepted yet
      const pendingConsultations = await Consultation.find({
        status: 'pending',
        vetId: null, // Not yet accepted by any vet
      })
        .populate('farmerId', 'name email phone profilePhoto avatar')
        .populate('animalId', 'animalName species breed photo')
        .sort({ createdAt: -1 })
        .lean();

      // Calculate distance for each consultation and filter by radius
      const consultationsWithDistance = pendingConsultations
        .map((consultation) => {
          if (!consultation.location || !consultation.location.lat || !consultation.location.lng) {
            return null;
          }

          const distance = calculateDistance(
            vetLat,
            vetLng,
            consultation.location.lat,
            consultation.location.lng
          );

          // Check if consultation is within the consultation's radius OR within maxDistance (25km)
          const consultationRadius = consultation.radius || 25000;
          const maxDistance = 25000; // 25km
          const effectiveRadius = Math.min(consultationRadius, maxDistance);

          if (distance <= effectiveRadius) {
            return {
              ...consultation,
              distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
              distanceKm: (Math.round((distance / 1000) * 100) / 100).toFixed(1), // Distance in km
            };
          }
          return null;
        })
        .filter(Boolean) // Remove null values
        .sort((a, b) => a.distance - b.distance); // Sort by distance

      incomingConsultationsCount = consultationsWithDistance.length;
      
      // Get first 2 for display
      // Also fetch FarmerProfile for profilePhoto
      const farmerIds = consultationsWithDistance
        .slice(0, 2)
        .map(c => c.farmerId?._id || c.farmerId)
        .filter(Boolean);
      
      const farmerProfiles = await FarmerProfile.find({ farmerId: { $in: farmerIds } })
        .select('farmerId profilePhoto')
        .lean();
      
      const farmerProfileMap = {};
      farmerProfiles.forEach(profile => {
        const farmerIdStr = profile.farmerId?.toString() || profile.farmerId;
        farmerProfileMap[farmerIdStr] = profile.profilePhoto;
      });
      
      incomingConsultationRequests = consultationsWithDistance
        .slice(0, 2)
        .map(request => {
          const farmerIdStr = request.farmerId?._id?.toString() || request.farmerId?.toString() || request.farmerId;
          const profilePhoto = farmerProfileMap[farmerIdStr] || request.farmerId?.avatar || request.farmerId?.profilePhoto;
          
          return {
            _id: request._id,
            farmerName: request.farmerId?.name,
            farmerPhoto: profilePhoto, // From FarmerProfile or User avatar
            farmerId: request.farmerId, // Include full farmer object
            animalName: request.animalId?.animalName,
            animalId: request.animalId, // Include full animal object
            symptoms: request.symptom || request.symptoms || request.description || 'Consultation',
            symptom: request.symptom, // Include symptom field
            images: request.images || [], // Include consultation images
            createdAt: request.createdAt,
            distance: request.distance, // Distance in meters
            distanceKm: request.distanceKm, // Distance in km
          };
        });
    } else {
      // If vet location not available, get all pending consultations (no distance filter)
      const pendingConsultations = await Consultation.find({
        status: 'pending',
        vetId: null,
      })
        .populate('farmerId', 'name email phone profilePhoto avatar')
        .populate('animalId', 'animalName species breed photo')
        .sort({ createdAt: -1 })
        .limit(2)
        .lean();

      incomingConsultationsCount = await Consultation.countDocuments({
        status: 'pending',
        vetId: null,
      });

      // Fetch FarmerProfile for profilePhoto
      const farmerIdsNoLocation = pendingConsultations
        .map(c => c.farmerId?._id || c.farmerId)
        .filter(Boolean);
      
      const farmerProfilesNoLocation = await FarmerProfile.find({ farmerId: { $in: farmerIdsNoLocation } })
        .select('farmerId profilePhoto')
        .lean();
      
      const farmerProfileMapNoLocation = {};
      farmerProfilesNoLocation.forEach(profile => {
        const farmerIdStr = profile.farmerId?.toString() || profile.farmerId;
        farmerProfileMapNoLocation[farmerIdStr] = profile.profilePhoto;
      });
      
      incomingConsultationRequests = pendingConsultations.map(request => {
        const farmerIdStr = request.farmerId?._id?.toString() || request.farmerId?.toString() || request.farmerId;
        const profilePhoto = farmerProfileMapNoLocation[farmerIdStr] || request.farmerId?.avatar || request.farmerId?.profilePhoto;
        
        return {
          _id: request._id,
          farmerName: request.farmerId?.name,
          farmerPhoto: profilePhoto, // From FarmerProfile or User avatar
          farmerId: request.farmerId,
          animalName: request.animalId?.animalName,
          animalId: request.animalId,
          symptoms: request.symptom || request.symptoms || request.description || 'Consultation',
          symptom: request.symptom,
          images: request.images || [],
          createdAt: request.createdAt,
          distance: null,
          distanceKm: null,
        };
      });
    }

    // Get recent activities (last 4 consultations, all statuses)
    const recentActivities = consultations
      .slice(0, 4)
      .map(consultation => ({
        _id: consultation._id,
        farmerName: consultation.farmerId?.name,
        farmerPhoto: consultation.farmerId?.profilePhoto,
        farmerId: consultation.farmerId, // Include full farmer object
        animalName: consultation.animalId?.animalName,
        animalPhoto: consultation.animalId?.photo,
        animalId: consultation.animalId, // Include full animal object
        consultationImage: consultation.images && consultation.images.length > 0 ? consultation.images[0] : null, // First image from consultation
        images: consultation.images || [], // All images
        status: consultation.status,
        createdAt: consultation.createdAt,
        updatedAt: consultation.updatedAt,
      }));

    // Get joined farmers count (farmers who have been associated with this vet)
    const VetFarmer = require('../models/VetFarmer');
    const onlineFarmers = await VetFarmer.countDocuments({ vetId });
    
    console.log('📊 My Farmers Count:', onlineFarmers);

    return {
      success: true,
      data: {
        activePrescriptions,
        incomingConsultations: incomingConsultationsCount, // Real count of pending requests
        completedCases,
        onlineFarmers,
        recentActivities,
        consultationRequests: incomingConsultationRequests, // Real pending requests with distance
        alerts: [], // Can be populated from alerts service if needed
      },
    };
  } catch (error) {
    console.error('Error getting vet dashboard:', error);
    return {
      success: false,
      message: 'Error fetching dashboard data',
      error: error.message,
      data: {
        activePrescriptions: 0,
        incomingConsultations: 0,
        completedCases: 0,
        onlineFarmers: 0,
        recentActivities: [],
        consultationRequests: [],
        alerts: [],
      },
    };
  }
};

/**
 * Get joined farmers for a vet
 */
const getJoinedFarmers = async (vetId) => {
  try {
    const VetFarmer = require('../models/VetFarmer');
    const User = require('../models/User');
    
    // Get all joined farmers with populated farmer details
    const joinedFarmers = await VetFarmer.find({ vetId })
      .populate('farmerId', 'name phone email avatar')
      .sort({ joinedAt: -1 })
      .lean();

    // Get FarmerProfile for additional details like profilePhoto
    const farmerIds = joinedFarmers
      .map(vf => vf.farmerId?._id || vf.farmerId)
      .filter(Boolean);

    const FarmerProfile = require('../models/FarmerProfile');
    const farmerProfiles = await FarmerProfile.find({ farmerId: { $in: farmerIds } })
      .select('farmerId profilePhoto')
      .lean();

    const farmerProfileMap = {};
    farmerProfiles.forEach(profile => {
      const farmerIdStr = profile.farmerId?.toString() || profile.farmerId;
      farmerProfileMap[farmerIdStr] = profile.profilePhoto;
    });

    // Format the response with all farmer details
    const farmersList = joinedFarmers.map(vf => {
      const farmerIdStr = vf.farmerId?._id?.toString() || vf.farmerId?.toString() || vf.farmerId;
      const profilePhoto = farmerProfileMap[farmerIdStr] || vf.farmerId?.avatar || vf.farmerId?.profilePhoto;
      
      return {
        _id: vf._id,
        farmerId: vf.farmerId?._id || vf.farmerId,
        name: vf.farmerId?.name || 'Unknown',
        phone: vf.farmerId?.phone || '',
        email: vf.farmerId?.email || '',
        profilePhoto: profilePhoto || vf.farmerId?.avatar || null,
        joinedAt: vf.joinedAt,
        joinedVia: vf.joinedVia,
      };
    });

    return {
      success: true,
      data: farmersList,
      count: farmersList.length,
    };
  } catch (error) {
    console.error('Error getting joined farmers:', error);
    return {
      success: false,
      message: 'Error fetching joined farmers',
      error: error.message,
      data: [],
      count: 0,
    };
  }
};

module.exports = {
  createOrUpdateProfile,
  getProfile,
  searchNearbyVets,
  updateRating,
  getAnimalsFromConsultations,
  getAnimalsByFarmerId,
  getVetDashboard,
  getJoinedFarmers,
};

