const mongoose = require('mongoose');

const labReportSchema = new mongoose.Schema(
  {
    testOrderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'TestOrder',
      default: null,
    },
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
    labOfficerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Lab Officer ID is required'],
    },
    testType: {
      type: String,
      required: [true, 'Test type is required'],
      trim: true,
    },
    sampleType: {
      type: String,
      enum: ['blood', 'milk', 'stool', 'urine', 'other'],
      required: [true, 'Sample type is required'],
    },
    testDate: {
      type: Date,
      default: Date.now,
    },
    resultStatus: {
      type: String,
      enum: ['positive', 'negative', 'normal', 'abnormal'],
      required: [true, 'Result status is required'],
    },
    values: {
      hemoglobin: { type: Number },
      wbcCount: { type: Number },
      infectionLevel: { type: String },
      mastitisLevel: { type: String },
      // Add more fields as needed
    },
    reportFileUrl: {
      type: String,
      default: '',
    },
    microscopeImageUrl: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      default: '',
    },
    blockchainHash: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
labReportSchema.index({ animalId: 1, testDate: -1 });
labReportSchema.index({ testOrderId: 1 });
labReportSchema.index({ farmerId: 1, testDate: -1 });

module.exports = mongoose.model('LabReport', labReportSchema);

