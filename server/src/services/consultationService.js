const User = require('../models/User');
const Consultation = require('../models/Consultation');
const Animal = require('../models/Animal');

/**
 * Find nearby veterinarians within radius
 * @param {Number} lat - Latitude
 * @param {Number} lng - Longitude
 * @param {Number} maxDistance - Maximum distance in meters (default: 25000 = 25km)
 * @returns {Array} - Array of nearby vets with distance
 */
const findNearbyVets = async (lat, lng, maxDistance = 25000) => {
  try {
    // Validate coordinates
    if (!lat || !lng || isNaN(lat) || isNaN(lng)) {
      return {
        success: false,
        message: 'Invalid coordinates provided',
        data: [],
        count: 0,
      };
    }

    console.log(`Searching for vets near: ${lat}, ${lng} within ${maxDistance}m`);

    // First, try with GeoJSON query (requires 2dsphere index)
    let vets = [];
    try {
      vets = await User.find({
        role: 'vet',
        isAvailable: { $ne: false }, // Allow true or undefined, but not false
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [lng, lat], // MongoDB uses [lng, lat]
            },
            $maxDistance: maxDistance,
          },
        },
      }).select('name email phone location avatar isAvailable onlineStatus');
    } catch (geoError) {
      console.error('GeoJSON query failed, trying fallback:', geoError.message);
      
      // Fallback: Get all vets with location and calculate distance manually
      const allVets = await User.find({
        role: 'vet',
        isAvailable: { $ne: false },
        'location.coordinates': { $exists: true, $ne: null },
        'location.type': 'Point',
      }).select('name email phone location avatar isAvailable onlineStatus');

      // Filter by distance manually
      vets = allVets.filter((vet) => {
        if (!vet.location || !vet.location.coordinates || vet.location.coordinates.length !== 2) {
          return false;
        }
        const distance = calculateDistance(
          lat,
          lng,
          vet.location.coordinates[1], // latitude
          vet.location.coordinates[0] // longitude
        );
        return distance <= maxDistance;
      });
    }

    console.log(`Found ${vets.length} vets with location`);

    // Calculate distance for each vet
    const vetsWithDistance = vets
      .map((vet) => {
        if (!vet.location || !vet.location.coordinates || vet.location.coordinates.length !== 2) {
          return null;
        }

        const distance = calculateDistance(
          lat,
          lng,
          vet.location.coordinates[1], // latitude
          vet.location.coordinates[0] // longitude
        );

        return {
          _id: vet._id,
          name: vet.name,
          email: vet.email,
          phone: vet.phone,
          avatar: vet.avatar,
          isAvailable: vet.isAvailable !== false,
          onlineStatus: vet.onlineStatus === true,
          distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
          distanceKm: Math.round((distance / 1000) * 100) / 100, // Distance in km
        };
      })
      .filter(Boolean); // Remove null values

    console.log(`Returning ${vetsWithDistance.length} vets within ${maxDistance / 1000}km`);

    return {
      success: true,
      data: vetsWithDistance,
      count: vetsWithDistance.length,
    };
  } catch (error) {
    console.error('Error finding nearby vets:', error);
    console.error('Error stack:', error.stack);
    return {
      success: false,
      message: 'Error finding nearby veterinarians',
      error: error.message,
      data: [],
      count: 0,
    };
  }
};

/**
 * Calculate distance between two coordinates using Haversine formula
 * @param {Number} lat1 - Latitude of point 1
 * @param {Number} lon1 - Longitude of point 1
 * @param {Number} lat2 - Latitude of point 2
 * @param {Number} lon2 - Longitude of point 2
 * @returns {Number} - Distance in meters
 */
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
};

const toRad = (degrees) => {
  return (degrees * Math.PI) / 180;
};

/**
 * Create consultation request
 * @param {String} farmerId - Farmer's user ID
 * @param {String} symptom - Symptom description
 * @param {String} mobileNumber - Farmer's mobile number
 * @param {Object} location - {lat, lng}
 * @param {String} animalId - Optional animal ID
 * @param {Number} radius - Search radius in meters
 * @returns {Object} - Created consultation
 */
const createConsultation = async (farmerId, symptom, mobileNumber, location, animalId = null, radius = 25000, images = []) => {
  try {
    const consultation = await Consultation.create({
      farmerId,
      animalId,
      symptom,
      mobileNumber,
      location: {
        lat: location.lat,
        lng: location.lng,
      },
      status: 'pending',
      radius,
      images: images || [],
    });

    // Populate farmer details
    const populatedConsultation = await Consultation.findById(consultation._id)
      .populate('farmerId', 'name email phone avatar')
      .populate('animalId', 'animalName species breed pashuAadhaarId');
    
    return {
      success: true,
      data: populatedConsultation,
      message: 'Consultation request created successfully',
    };

  } catch (error) {
    console.error('Error creating consultation:', error);
    return {
      success: false,
      message: 'Error creating consultation request',
      error: error.message,
    };
  }
};

/**
 * Vet accepts consultation
 * @param {String} consultationId - Consultation ID
 * @param {String} vetId - Veterinarian's user ID
 * @returns {Object} - Updated consultation
 */
const acceptConsultation = async (consultationId, vetId) => {
  try {
    const consultation = await Consultation.findById(consultationId);

    if (!consultation) {
      return {
        success: false,
        message: 'Consultation not found',
      };
    }

    if (consultation.status !== 'pending') {
      return {
        success: false,
        message: `Consultation is already ${consultation.status}`,
      };
    }

    // Update consultation
    consultation.vetId = vetId;
    consultation.status = 'active';
    consultation.acceptedAt = new Date();
    await consultation.save();

    // Add farmer to vet's joined farmers list (if not already added)
    try {
      const VetFarmer = require('../models/VetFarmer');
      await VetFarmer.findOneAndUpdate(
        { vetId, farmerId: consultation.farmerId },
        {
          vetId,
          farmerId: consultation.farmerId,
          joinedVia: 'consultation',
          sourceId: consultationId,
          joinedAt: new Date(),
        },
        { upsert: true, new: true }
      );
    } catch (vetFarmerError) {
      // Log error but don't fail consultation acceptance
      console.error('Error adding farmer to vet joined list:', vetFarmerError);
    }

    // Populate vet and farmer details
    await consultation.populate('vetId', 'name email phone avatar');
    await consultation.populate('farmerId', 'name email phone avatar');

    return {
      success: true,
      data: consultation,
      message: 'Consultation accepted successfully',
    };
  } catch (error) {
    console.error('Error accepting consultation:', error);
    return {
      success: false,
      message: 'Error accepting consultation',
      error: error.message,
    };
  }
};

/**
 * Get consultation by ID
 * @param {String} consultationId - Consultation ID
 * @returns {Object} - Consultation details
 */
const getConsultationById = async (consultationId) => {
  try {
    const consultation = await Consultation.findById(consultationId)
      .populate('farmerId', 'name email phone avatar')
      .populate('vetId', 'name email phone avatar location')
      .populate('animalId', 'animalName species breed pashuAadhaarId');

    if (!consultation) {
      return {
        success: false,
        message: 'Consultation not found',
      };
    }

    return {
      success: true,
      data: consultation,
    };
  } catch (error) {
    console.error('Error getting consultation:', error);
    return {
      success: false,
      message: 'Error fetching consultation',
      error: error.message,
    };
  }
};

/**
 * Cleanup old consultations (older than 15 days)
 * This function deletes consultations that are older than 15 days
 * @returns {Object} - Result of cleanup operation
 */
const cleanupOldConsultations = async () => {
  try {
    const fifteenDaysAgo = new Date();
    fifteenDaysAgo.setDate(fifteenDaysAgo.getDate() - 15);

    // Delete consultations older than 15 days
    // Use closedAt if available, otherwise use createdAt
    const result = await Consultation.deleteMany({
      $or: [
        // If consultation has closedAt, check if it's older than 15 days
        {
          closedAt: { $exists: true, $ne: null },
          closedAt: { $lt: fifteenDaysAgo },
        },
        // If no closedAt, check createdAt (for old pending/rejected consultations)
        {
          closedAt: { $exists: false },
          createdAt: { $lt: fifteenDaysAgo },
        },
        {
          closedAt: null,
          createdAt: { $lt: fifteenDaysAgo },
        },
      ],
    });

    console.log(`[Cleanup] Deleted ${result.deletedCount} consultations older than 15 days`);

    return {
      success: true,
      deletedCount: result.deletedCount,
      message: `Deleted ${result.deletedCount} old consultations`,
    };
  } catch (error) {
    console.error('Error cleaning up old consultations:', error);
    return {
      success: false,
      message: 'Error cleaning up old consultations',
      error: error.message,
    };
  }
};

/**
 * Get consultations for farmer
 * @param {String} farmerId - Farmer's user ID
 * @returns {Array} - List of consultations
 */
const getFarmerConsultations = async (farmerId) => {
  try {
    // Cleanup old consultations before fetching
    await cleanupOldConsultations();

    const consultations = await Consultation.find({ farmerId })
      .populate('vetId', 'name email phone avatar')
      .populate('animalId', 'animalName species breed')
      .sort({ createdAt: -1 });

    return {
      success: true,
      data: consultations,
    };
  } catch (error) {
    console.error('Error getting farmer consultations:', error);
    return {
      success: false,
      message: 'Error fetching consultations',
      error: error.message,
    };
  }
};

/**
 * Get consultations for vet
 * @param {String} vetId - Veterinarian's user ID
 * @returns {Array} - List of consultations
 */
const getVetConsultations = async (vetId) => {
  try {
    // Cleanup old consultations before fetching
    await cleanupOldConsultations();

    const consultations = await Consultation.find({ vetId })
      .populate('farmerId', 'name email phone profilePhoto avatar')
      .populate('animalId', 'animalName species breed photo')
      .sort({ createdAt: -1 })
      .lean();

    return {
      success: true,
      data: consultations,
    };
  } catch (error) {
    console.error('Error getting vet consultations:', error);
    return {
      success: false,
      message: 'Error fetching consultations',
      error: error.message,
    };
  }
};

/**
 * Get pending consultations near vet's location
 * @param {Number} vetLat - Veterinarian's latitude
 * @param {Number} vetLng - Veterinarian's longitude
 * @param {Number} maxDistance - Maximum distance in meters (default: 25000)
 * @returns {Array} - List of pending consultations with distance
 */
const getPendingConsultationsNearVet = async (vetLat, vetLng, maxDistance = 25000) => {
  try {
    // Cleanup old consultations before fetching
    await cleanupOldConsultations();

    // Get all pending consultations
    const pendingConsultations = await Consultation.find({ 
      status: 'pending',
      vetId: null // Only get consultations that haven't been accepted yet
    })
      .populate('farmerId', 'name email phone profilePhoto avatar')
      .populate('animalId', 'animalName species breed photo pashuAadhaarId')
      .sort({ createdAt: -1 });

    // Calculate distance for each consultation and filter by maxDistance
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

        // Check if consultation is within the consultation's radius OR within maxDistance
        const consultationRadius = consultation.radius || 25000;
        const effectiveRadius = Math.min(consultationRadius, maxDistance);

        if (distance <= effectiveRadius) {
          return {
            ...consultation.toObject(),
            distance: Math.round(distance * 100) / 100, // Round to 2 decimal places
            distanceKm: Math.round((distance / 1000) * 100) / 100, // Distance in km
          };
        }
        return null;
      })
      .filter(Boolean) // Remove null values
      .sort((a, b) => a.distance - b.distance); // Sort by distance

    return {
      success: true,
      data: consultationsWithDistance,
      count: consultationsWithDistance.length,
    };
  } catch (error) {
    console.error('Error getting pending consultations near vet:', error);
    return {
      success: false,
      message: 'Error fetching pending consultations',
      error: error.message,
      data: [],
      count: 0,
    };
  }
};

/**
 * Update consultation status
 * @param {String} consultationId - Consultation ID
 * @param {String} status - New status
 * @returns {Object} - Updated consultation
 */
const updateConsultationStatus = async (consultationId, status) => {
  try {
    // Validate status
    const validStatuses = ['pending', 'active', 'closed', 'rejected', 'completed'];
    if (!validStatuses.includes(status)) {
      return {
        success: false,
        message: `Invalid status. Allowed values: ${validStatuses.join(', ')}`,
      };
    }

    const updateData = {
      status,
    };

    // Set closedAt for both 'closed' and 'completed' statuses
    if (status === 'closed' || status === 'completed') {
      updateData.closedAt = new Date();
    }

    const consultation = await Consultation.findByIdAndUpdate(
      consultationId,
      updateData,
      { new: true }
    )
      .populate('farmerId', 'name email phone avatar')
      .populate('vetId', 'name email phone avatar');

    if (!consultation) {
      return {
        success: false,
        message: 'Consultation not found',
      };
    }

    return {
      success: true,
      data: consultation,
    };
  } catch (error) {
    console.error('Error updating consultation status:', error);
    return {
      success: false,
      message: 'Error updating consultation',
      error: error.message,
    };
  }
};

module.exports = {
  findNearbyVets,
  createConsultation,
  acceptConsultation,
  getConsultationById,
  getFarmerConsultations,
  getVetConsultations,
  getPendingConsultationsNearVet,
  updateConsultationStatus,
  calculateDistance,
  cleanupOldConsultations,
};

