const mongoose = require('mongoose');
const RewardPoint = require('../models/RewardPoint');
const FarmerProfile = require('../models/FarmerProfile');

/**
 * Award points to a farmer
 * @param {String} farmerId - Farmer's user ID
 * @param {Number} points - Points to award (positive number)
 * @param {String} source - Source of points (task_completion, treatment_completion, etc.)
 * @param {String} description - Description of the reward
 * @param {String} referenceId - ID of the related document (task, treatment, etc.)
 * @param {String} referenceModel - Model name of the reference (PrescriptionTask, Treatment, etc.)
 * @returns {Object} - Created reward point transaction
 */
const awardPoints = async (farmerId, points, source = 'task_completion', description = '', referenceId = null, referenceModel = null) => {
  try {
    if (!farmerId || !points || points <= 0) {
      throw new Error('Invalid parameters for awarding points');
    }

    // Create reward point transaction
    const rewardPoint = await RewardPoint.create({
      farmerId,
      points,
      type: 'earned',
      source,
      description: description || getDefaultDescription(source),
      referenceId,
      referenceModel,
      status: 'active',
    });

    // Update farmer's total reward points
    await FarmerProfile.findOneAndUpdate(
      { farmerId },
      { $inc: { rewardPoints: points } },
      { upsert: true, new: true }
    );

    return {
      success: true,
      data: rewardPoint,
      message: `${points} points awarded successfully`,
    };
  } catch (error) {
    console.error('Error awarding points:', error);
    return {
      success: false,
      message: 'Failed to award points',
      error: error.message,
    };
  }
};

/**
 * Get default description based on source
 */
const getDefaultDescription = (source) => {
  const descriptions = {
    task_completion: 'Task completed successfully',
    treatment_completion: 'Treatment completed successfully',
    prescription_completion: 'Prescription completed successfully',
    referral: 'Referral bonus',
    bonus: 'Bonus points',
    other: 'Points awarded',
  };
  return descriptions[source] || 'Points awarded';
};

/**
 * Get farmer's reward points summary
 * @param {String} farmerId - Farmer's user ID
 * @returns {Object} - Reward points summary
 */
const getFarmerRewardPoints = async (farmerId) => {
  try {
    const profile = await FarmerProfile.findOne({ farmerId });
    const totalPoints = profile?.rewardPoints || 0;

    // Get recent transactions
    const transactions = await RewardPoint.find({ farmerId })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    // Calculate statistics
    const totalEarned = await RewardPoint.aggregate([
      { $match: { farmerId: new mongoose.Types.ObjectId(farmerId), type: 'earned' } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]);

    const totalRedeemed = await RewardPoint.aggregate([
      { $match: { farmerId: new mongoose.Types.ObjectId(farmerId), type: 'redeemed' } },
      { $group: { _id: null, total: { $sum: '$points' } } },
    ]);

    return {
      success: true,
      data: {
        totalPoints,
        totalEarned: totalEarned[0]?.total || 0,
        totalRedeemed: totalRedeemed[0]?.total || 0,
        transactions,
      },
    };
  } catch (error) {
    console.error('Error getting farmer reward points:', error);
    return {
      success: false,
      message: 'Failed to get reward points',
      error: error.message,
    };
  }
};

/**
 * Get reward points history
 * @param {String} farmerId - Farmer's user ID
 * @param {Number} limit - Number of records to return
 * @param {Number} skip - Number of records to skip
 * @returns {Object} - Reward points history
 */
const getRewardPointsHistory = async (farmerId, limit = 50, skip = 0) => {
  try {
    const transactions = await RewardPoint.find({ farmerId })
      .sort({ createdAt: -1 })
      .limit(limit)
      .skip(skip)
      .lean();

    const total = await RewardPoint.countDocuments({ farmerId });

    return {
      success: true,
      data: {
        transactions,
        pagination: {
          total,
          limit,
          skip,
          hasMore: skip + limit < total,
        },
      },
    };
  } catch (error) {
    console.error('Error getting reward points history:', error);
    return {
      success: false,
      message: 'Failed to get reward points history',
      error: error.message,
    };
  }
};

module.exports = {
  awardPoints,
  getFarmerRewardPoints,
  getRewardPointsHistory,
};

