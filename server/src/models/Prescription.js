const mongoose = require('mongoose');

const medicineSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Medicine name is required'],
    trim: true,
  },
  quantity: {
    type: Number,
    required: [true, 'Quantity is required'],
    min: 1,
  },
  dosage: {
    type: String,
    required: [true, 'Dosage is required'],
    trim: true,
  },
  dosagePerKg: {
    type: Number,
    min: 0,
  },
  totalDosage: {
    type: Number,
    min: 0,
  },
  totalDosageUnit: {
    type: String,
    enum: ['ml', 'mg', 'tablets', 'cc'],
    trim: true,
  },
  days: {
    type: Number,
    required: [true, 'Duration in days is required'],
    min: 1,
  },
  frequency: {
    type: String,
    enum: ['once', 'twice', 'thrice', 'daily'],
    default: 'twice',
  },
  notes: {
    type: String,
    trim: true,
  },
}, { _id: false });

const prescriptionSchema = new mongoose.Schema(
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
    disease: {
      type: String,
      required: [true, 'Disease is required'],
      trim: true,
    },
    symptoms: {
      type: [String],
      default: [],
    },
    medicines: {
      type: [medicineSchema],
      required: [true, 'Medicines are required'],
      validate: {
        validator: function(v) {
          return v && v.length > 0;
        },
        message: 'At least one medicine is required',
      },
    },
    diagnosis: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'DISPENSED'],
      default: 'PENDING',
    },
    chemistStatus: {
      type: String,
      enum: ['NOT_DONE', 'DONE'],
      default: 'NOT_DONE',
    },
    farmerStatus: {
      type: String,
      enum: ['NOT_DONE', 'DONE'],
      default: 'NOT_DONE',
    },
    dispensedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    dispensedAt: {
      type: Date,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
prescriptionSchema.index({ animalId: 1, status: 1, createdAt: -1 });
prescriptionSchema.index({ farmerId: 1, status: 1 });
prescriptionSchema.index({ vetId: 1, createdAt: -1 });
prescriptionSchema.index({ chemistStatus: 1, farmerStatus: 1, status: 1 });

// Auto-update status when both chemist and farmer mark as done
prescriptionSchema.pre('save', function(next) {
  if (this.chemistStatus === 'DONE' && this.farmerStatus === 'DONE' && this.status === 'PENDING') {
    this.status = 'DISPENSED';
    this.completedAt = new Date();
  }
  next();
});

module.exports = mongoose.model('Prescription', prescriptionSchema);

