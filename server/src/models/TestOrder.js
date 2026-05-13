const mongoose = require('mongoose');

const testOrderSchema = new mongoose.Schema(
  {
    animalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    vetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vet ID is required'],
    },
    testType: {
      type: String,
      required: [true, 'Test type is required'],
      trim: true,
    },
    symptoms: {
      type: String,
      required: [true, 'Symptoms are required'],
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    urgencyLevel: {
      type: String,
      enum: ['normal', 'high', 'emergency'],
      default: 'normal',
    },
    expectedDueTime: {
      type: Date,
    },
    status: {
      type: String,
      enum: ['pending', 'awaiting_sample', 'sample_received', 'in_progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    prescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Treatment',
      default: null,
    },
    sampleReceivedAt: {
      type: Date,
    },
    labOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
testOrderSchema.index({ vetId: 1, createdAt: -1 });
testOrderSchema.index({ status: 1, createdAt: -1 });
testOrderSchema.index({ farmerId: 1, createdAt: -1 });
testOrderSchema.index({ animalId: 1, createdAt: -1 });

module.exports = mongoose.model('TestOrder', testOrderSchema);

