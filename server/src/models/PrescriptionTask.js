const mongoose = require('mongoose');

const prescriptionTaskSchema = new mongoose.Schema(
  {
    prescriptionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Prescription',
      required: [true, 'Prescription ID is required'],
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
    taskDate: {
      type: Date,
      required: [true, 'Task date is required'],
    },
    dayNumber: {
      type: Number,
      required: [true, 'Day number is required'],
      min: 1,
    },
    medicines: {
      type: [
        {
          name: String,
          dosage: String,
          frequency: String,
          quantity: Number,
        },
      ],
      default: [],
    },
    isCompleted: {
      type: Boolean,
      default: false,
    },
    completedAt: {
      type: Date,
    },
    notes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
prescriptionTaskSchema.index({ prescriptionId: 1, taskDate: 1 });
prescriptionTaskSchema.index({ animalId: 1, taskDate: 1 });
prescriptionTaskSchema.index({ farmerId: 1, isCompleted: 1 });
prescriptionTaskSchema.index({ taskDate: 1, isCompleted: 1 });

module.exports = mongoose.model('PrescriptionTask', prescriptionTaskSchema);

