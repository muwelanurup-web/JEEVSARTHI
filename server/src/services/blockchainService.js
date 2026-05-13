const BlockchainRecord = require('../models/BlockchainRecord');
const Treatment = require('../models/Treatment');
const { generateHash, verifyHash } = require('../config/blockchain');
const User = require('../models/User');
const Animal = require('../models/Animal');

/**
 * Verify treatment record integrity
 * @param {String} treatmentId - Treatment ID to verify
 * @returns {Object} - Verification result
 */
const verifyTreatmentRecord = async (treatmentId) => {
  try {
    const treatment = await Treatment.findById(treatmentId)
      .populate('farmerId', 'name phone')
      .populate('vetId', 'name email')
      .populate('animalId', 'pashuAadhaarId animalName');

    if (!treatment) {
      return {
        success: false,
        verified: false,
        error: 'Treatment not found',
      };
    }

    // Get blockchain record
    const blockchainRecord = await BlockchainRecord.findOne({
      referenceId: treatmentId,
      type: 'treatment',
    });

    if (!blockchainRecord) {
      return {
        success: true,
        verified: false,
        status: 'no_hash',
        message: 'No blockchain hash found for this treatment',
        treatment: {
          id: treatment._id,
          medicine: treatment.medicine,
          dateGiven: treatment.dateGiven,
        },
      };
    }

    // Use the original hashData from blockchainRecord.data if available (most accurate)
    // This ensures we use the exact same data structure that was used when creating the hash
    let hashData = blockchainRecord.data;
    
    // If blockchainRecord.data doesn't exist or is incomplete, reconstruct it
    // IMPORTANT: Must match the exact format used in treatmentService.js when creating the hash
    if (!hashData || !hashData.treatmentId) {
      // Get previous hash for chain integrity (same as when created)
      const lastBlockchainRecord = await BlockchainRecord.findOne({ type: 'treatment' })
        .sort({ timestamp: -1 })
        .select('hash');
      const previousHash = lastBlockchainRecord ? lastBlockchainRecord.hash : '';
      
      // Prepare data for hash verification (EXACT format as when created in treatmentService.js)
      // Note: ObjectIds and Dates will be serialized by JSON.stringify, so we keep them as-is
      hashData = {
        type: 'treatment',
        treatmentId: treatment._id, // ObjectId - will be serialized by JSON.stringify
        animalId: treatment.animalId?._id || treatment.animalId, // ObjectId
        farmerId: treatment.farmerId?._id || treatment.farmerId, // ObjectId
        medicine: treatment.medicine,
        dosage: treatment.dosage,
        dateGiven: treatment.dateGiven, // Date object - will be serialized by JSON.stringify
        withdrawalEndDate: treatment.withdrawalEndDate, // Date object
        riskScore: treatment.riskScore,
        previousHash, // Include previousHash (was in original hashData)
        timestamp: blockchainRecord.timestamp || new Date(), // Use original timestamp from blockchain record
      };
    } else {
      // Use the stored data, but ensure it has all required fields
      // The stored data is the exact format used when creating the hash
      hashData = {
        ...hashData,
        // Ensure previousHash is included if it was in the original
        previousHash: hashData.previousHash || '',
      };
    }

    // Generate current hash
    const currentHash = generateHash(hashData);

    // Compare with stored hash
    const isVerified = currentHash === blockchainRecord.hash;

    // Check previous hash chain integrity
    let chainIntegrity = true;
    let previousHashStatus = 'valid';
    if (blockchainRecord.previousHash) {
      const previousRecord = await BlockchainRecord.findOne({
        hash: blockchainRecord.previousHash,
        type: 'treatment',
      });
      if (!previousRecord) {
        chainIntegrity = false;
        previousHashStatus = 'missing';
      }
    }

    return {
      success: true,
      verified: isVerified && chainIntegrity,
      status: isVerified && chainIntegrity ? 'verified' : 'tampered',
      message: isVerified && chainIntegrity
        ? 'Treatment record is verified and untampered'
        : 'Hash mismatch detected - record may have been modified',
      hash: blockchainRecord.hash,
      currentHash,
      previousHash: blockchainRecord.previousHash,
      previousHashStatus,
      chainIntegrity,
      timestamp: blockchainRecord.timestamp,
      treatment: {
        id: treatment._id,
        medicine: treatment.medicine,
        dosage: treatment.dosage,
        dateGiven: treatment.dateGiven,
        withdrawalEndDate: treatment.withdrawalEndDate,
        farmerName: treatment.farmerId?.name,
        vetName: treatment.vetId?.name,
        animalId: treatment.animalId?.pashuAadhaarId || treatment.animalId?._id,
      },
    };
  } catch (error) {
    console.error('Error verifying treatment record:', error);
    return {
      success: false,
      verified: false,
      error: error.message,
    };
  }
};

/**
 * Get blockchain statistics
 * @returns {Object} - Blockchain statistics
 */
const getBlockchainStats = async () => {
  try {
    const totalRecords = await BlockchainRecord.countDocuments({ type: 'treatment' });
    const verifiedRecords = await BlockchainRecord.countDocuments({
      type: 'treatment',
      verified: true,
    });

    // Get tampered records (records where hash doesn't match)
    const allTreatments = await Treatment.find({ blockchainHash: { $ne: '' } })
      .select('_id blockchainHash')
      .limit(1000); // Limit for performance

    let tamperedCount = 0;
    for (const treatment of allTreatments) {
      const verification = await verifyTreatmentRecord(treatment._id);
      if (!verification.verified) {
        tamperedCount++;
      }
    }

    // Get records by date (last 30 days)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentRecords = await BlockchainRecord.countDocuments({
      type: 'treatment',
      timestamp: { $gte: thirtyDaysAgo },
    });

    return {
      success: true,
      data: {
        totalRecords,
        verifiedRecords,
        tamperedRecords: tamperedCount,
        recentRecords,
        integrityPercentage: totalRecords > 0
          ? ((verifiedRecords / totalRecords) * 100).toFixed(2)
          : 100,
      },
    };
  } catch (error) {
    console.error('Error getting blockchain stats:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Get tampering alerts
 * @param {Object} filters - Filters (district, state, date range)
 * @returns {Object} - Tampering alerts
 */
const getTamperingAlerts = async (filters = {}) => {
  try {
    const { district, state, startDate, endDate, limit = 50 } = filters;

    // Build query for treatments
    const treatmentQuery = {};
    if (district || state) {
      // Need to populate farmer to get location
      const farmerQuery = {};
      if (district) farmerQuery.district = district;
      if (state) farmerQuery.state = state;

      const farmers = await User.find(farmerQuery).select('_id');
      treatmentQuery.farmerId = { $in: farmers.map((f) => f._id) };
    }

    if (startDate || endDate) {
      treatmentQuery.createdAt = {};
      if (startDate) treatmentQuery.createdAt.$gte = new Date(startDate);
      if (endDate) treatmentQuery.createdAt.$lte = new Date(endDate);
    }

    const treatments = await Treatment.find(treatmentQuery)
      .populate('farmerId', 'name district state')
      .populate('animalId', 'pashuAadhaarId')
      .limit(limit)
      .sort({ createdAt: -1 });

    const tamperedRecords = [];

    for (const treatment of treatments) {
      if (treatment.blockchainHash) {
        const verification = await verifyTreatmentRecord(treatment._id);
        if (!verification.verified) {
          tamperedRecords.push({
            treatmentId: treatment._id,
            medicine: treatment.medicine,
            dateGiven: treatment.dateGiven,
            farmerName: treatment.farmerId?.name,
            district: treatment.farmerId?.district,
            state: treatment.farmerId?.state,
            animalId: treatment.animalId?.pashuAadhaarId,
            hash: verification.hash,
            status: verification.status,
            message: verification.message,
            timestamp: verification.timestamp,
          });
        }
      }
    }

    return {
      success: true,
      data: tamperedRecords,
      count: tamperedRecords.length,
    };
  } catch (error) {
    console.error('Error getting tampering alerts:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Get chain integrity timeline
 * @param {Number} limit - Number of records to return
 * @returns {Object} - Chain integrity data
 */
const getChainIntegrityTimeline = async (limit = 100) => {
  try {
    const records = await BlockchainRecord.find({ type: 'treatment' })
      .sort({ timestamp: -1 })
      .limit(limit)
      .populate({
        path: 'referenceId',
        select: 'medicine farmerId vetId',
        populate: [
          { path: 'farmerId', select: 'name' },
          { path: 'vetId', select: 'name' },
        ],
      });

    const timeline = [];

    for (let i = 0; i < records.length; i++) {
      const record = records[i];
      const treatment = record.referenceId;

      // Verify chain link
      let chainValid = true;
      if (record.previousHash) {
        const previousRecord = await BlockchainRecord.findOne({
          hash: record.previousHash,
        });
        chainValid = !!previousRecord;
      }

      // Verify hash
      let hashValid = true;
      if (treatment) {
        const verification = await verifyTreatmentRecord(treatment._id);
        hashValid = verification.verified;
      }

      timeline.push({
        blockIndex: records.length - i,
        hash: record.hash,
        previousHash: record.previousHash,
        timestamp: record.timestamp,
        medicine: treatment?.medicine || 'N/A',
        farmerName: treatment?.farmerId?.name || 'N/A',
        vetName: treatment?.vetId?.name || 'N/A',
        chainValid,
        hashValid,
        status: chainValid && hashValid ? 'verified' : 'tampered',
      });
    }

    return {
      success: true,
      data: timeline,
    };
  } catch (error) {
    console.error('Error getting chain integrity timeline:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Get district-wise blockchain integrity
 * @returns {Object} - District-wise integrity data
 */
const getDistrictWiseIntegrity = async () => {
  try {
    const farmers = await User.find({ role: 'farmer' })
      .select('_id district state')
      .populate('district state');

    const districtMap = {};

    for (const farmer of farmers) {
      const district = farmer.district || 'Unknown';
      const state = farmer.state || 'Unknown';
      const key = `${state}-${district}`;

      if (!districtMap[key]) {
        districtMap[key] = {
          district,
          state,
          total: 0,
          verified: 0,
          tampered: 0,
        };
      }

      // Get treatments for this farmer
      const treatments = await Treatment.find({ farmerId: farmer._id })
        .select('_id blockchainHash')
        .limit(100); // Limit for performance

      for (const treatment of treatments) {
        if (treatment.blockchainHash) {
          districtMap[key].total++;
          const verification = await verifyTreatmentRecord(treatment._id);
          if (verification.verified) {
            districtMap[key].verified++;
          } else {
            districtMap[key].tampered++;
          }
        }
      }
    }

    const result = Object.values(districtMap).map((item) => ({
      ...item,
      status:
        item.tampered > 0
          ? 'critical'
          : item.total === 0
          ? 'unknown'
          : 'safe',
      integrityPercentage:
        item.total > 0 ? ((item.verified / item.total) * 100).toFixed(2) : 0,
    }));

    return {
      success: true,
      data: result,
    };
  } catch (error) {
    console.error('Error getting district-wise integrity:', error);
    return {
      success: false,
      error: error.message,
    };
  }
};

/**
 * Verify any record by ID or hash
 * @param {String} identifier - Treatment ID or hash
 * @returns {Object} - Verification result
 */
const verifyRecord = async (identifier) => {
  try {
    // Try as treatment ID first
    let treatment = await Treatment.findById(identifier);

    if (treatment) {
      return await verifyTreatmentRecord(identifier);
    }

    // Try as hash
    const blockchainRecord = await BlockchainRecord.findOne({ hash: identifier });
    if (blockchainRecord) {
      return await verifyTreatmentRecord(blockchainRecord.referenceId);
    }

    return {
      success: false,
      verified: false,
      error: 'Record not found',
    };
  } catch (error) {
    console.error('Error verifying record:', error);
    return {
      success: false,
      verified: false,
      error: error.message,
    };
  }
};

module.exports = {
  verifyTreatmentRecord,
  getBlockchainStats,
  getTamperingAlerts,
  getChainIntegrityTimeline,
  getDistrictWiseIntegrity,
  verifyRecord,
};

