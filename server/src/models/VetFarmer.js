const mongoose = require('mongoose');

const vetFarmerSchema = new mongoose.Schema(
  {
    vetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    joinedAt: {
      type: Date,
      default: Date.now,
    },
    joinedVia: {
      type: String,
      enum: ['consultation', 'prescription'],
      required: true,
    },
    // Reference to the consultation or prescription that triggered the join
    sourceId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure one entry per vet-farmer pair
vetFarmerSchema.index({ vetId: 1, farmerId: 1 }, { unique: true });

module.exports = mongoose.model('VetFarmer', vetFarmerSchema);

