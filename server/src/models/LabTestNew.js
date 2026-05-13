const mongoose = require('mongoose');

/**
 * Comprehensive Lab Test Model for Veterinary Testing & MRL Monitoring
 * Supports biochemical tests, residue tests, and MRL compliance checking
 */
const labTestSchema = new mongoose.Schema(
  {
    animalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
      index: true,
    },
    orderedByVetId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Vet ID is required'],
      index: true,
    },
    labId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    testType: {
      type: String,
      enum: ['biochemical', 'residue', 'culture', 'other'],
      required: [true, 'Test type is required'],
    },
    testNames: {
      type: [String],
      required: [true, 'At least one test name is required'],
      validate: {
        validator: (v) => Array.isArray(v) && v.length > 0,
        message: 'At least one test name is required',
      },
    },
    sampleType: {
      type: String,
      required: [true, 'Sample type is required'],
      enum: ['Milk', 'Blood', 'Serum', 'Urine', 'Fecal', 'Tissue', 'Skin scraping', 'Nasal swab', 'Other'],
    },
    urgency: {
      type: String,
      enum: ['Normal', 'Urgent', 'Critical'],
      default: 'Normal',
    },
    expectedDueTime: {
      type: Date,
      default: null,
    },
    status: {
      type: String,
      enum: ['PENDING', 'COMPLETED', 'CANCELLED'],
      default: 'PENDING',
      index: true,
    },
    result: {
      reportedAt: {
        type: Date,
        default: null,
      },
      reportedByLabUserId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null,
      },
      // Biochemical test values
      values: {
        TB: { type: Number, default: null },
        Creatinine: { type: Number, default: null },
        BUN: { type: Number, default: null },
        Glucose: { type: Number, default: null },
        Sodium: { type: Number, default: null },
        Potassium: { type: Number, default: null },
        Phosphorus: { type: Number, default: null },
        Calcium: { type: Number, default: null },
        TotalProtein: { type: Number, default: null },
      },
      // Residue tests with MRL evaluation
      residues: [
        {
          substance: {
            type: String,
            required: true,
          },
          value: {
            type: Number,
            required: true,
            min: 0,
          },
          unit: {
            type: String,
            required: true,
            enum: ['ppb', 'ppm', 'mg/kg', 'μg/kg'],
          },
          mrlLimit: {
            type: Number,
            default: null,
          },
          status: {
            type: String,
            enum: ['SAFE', 'ABOVE_MRL', 'UNKNOWN'],
            default: 'UNKNOWN',
          },
          withdrawalHours: {
            type: Number,
            default: null,
          },
          withdrawalEndAt: {
            type: Date,
            default: null,
          },
        },
      ],
      overallInterpretation: {
        type: String,
        default: '',
      },
    },
    notes: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for performance
labTestSchema.index({ animalId: 1, createdAt: -1 });
labTestSchema.index({ orderedByVetId: 1, createdAt: -1 });
labTestSchema.index({ labId: 1, status: 1 });
labTestSchema.index({ status: 1, createdAt: -1 });
labTestSchema.index({ 'result.residues.status': 1 });

// Virtual to check if any residue is above MRL
labTestSchema.virtual('hasMRLViolation').get(function() {
  if (!this.result || !this.result.residues) return false;
  return this.result.residues.some((r) => r.status === 'ABOVE_MRL');
});

// Virtual to get active withdrawal period
labTestSchema.virtual('activeWithdrawal').get(function() {
  if (!this.result || !this.result.residues) return null;
  const activeWithdrawals = this.result.residues.filter(
    (r) => r.withdrawalEndAt && new Date(r.withdrawalEndAt) > new Date()
  );
  if (activeWithdrawals.length === 0) return null;
  // Return the latest withdrawal end date
  return new Date(
    Math.max(...activeWithdrawals.map((w) => new Date(w.withdrawalEndAt).getTime()))
  );
});

module.exports = mongoose.model('LabTestNew', labTestSchema);

