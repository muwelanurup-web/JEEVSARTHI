const mongoose = require('mongoose');

const rewardPointSchema = new mongoose.Schema(
  {
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    points: {
      type: Number,
      required: [true, 'Points are required'],
      default: 0,
    },
    type: {
      type: String,
      enum: ['earned', 'redeemed', 'expired', 'bonus'],
      required: [true, 'Transaction type is required'],
      default: 'earned',
    },
    source: {
      type: String,
      enum: ['task_completion', 'treatment_completion', 'prescription_completion', 'referral', 'bonus', 'redemption', 'other'],
      default: 'task_completion',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'referenceModel',
    },
    referenceModel: {
      type: String,
      enum: ['PrescriptionTask', 'Treatment', 'Prescription', null],
    },
    status: {
      type: String,
      enum: ['active', 'expired', 'redeemed'],
      default: 'active',
    },
    expiresAt: {
      type: Date,
      default: null, // Points don't expire by default, but can be set
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
rewardPointSchema.index({ farmerId: 1, createdAt: -1 });
rewardPointSchema.index({ farmerId: 1, status: 1 });
rewardPointSchema.index({ referenceId: 1, referenceModel: 1 });

module.exports = mongoose.model('RewardPoint', rewardPointSchema);

