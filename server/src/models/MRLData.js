const mongoose = require('mongoose');

/**
 * MRL (Maximum Residue Limit) Master Data Model
 * Contains regulatory limits for various substances in different species and sample types
 */
const mrlDataSchema = new mongoose.Schema(
  {
    substance: {
      type: String,
      required: [true, 'Substance name is required'],
      trim: true,
      index: true,
    },
    species: {
      type: String,
      required: [true, 'Species is required'],
      trim: true,
      index: true,
    },
    sample: {
      type: String,
      required: [true, 'Sample type is required'],
      enum: ['Milk', 'Blood', 'Serum', 'Urine', 'Fecal', 'Tissue', 'Meat', 'Other'],
      index: true,
    },
    mrl: {
      type: Number,
      required: [true, 'MRL value is required'],
      min: 0,
    },
    unit: {
      type: String,
      required: [true, 'Unit is required'],
      enum: ['ppb', 'ppm', 'mg/kg', 'μg/kg'],
      default: 'ppb',
    },
    defaultWithdrawalHours: {
      type: Number,
      required: [true, 'Default withdrawal hours is required'],
      min: 0,
      default: 72,
    },
    description: {
      type: String,
      default: '',
    },
    regulatorySource: {
      type: String,
      default: 'FSSAI/Codex',
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient lookups
mrlDataSchema.index({ substance: 1, species: 1, sample: 1 }, { unique: true });

// Method to find MRL by substance, species, and sample
mrlDataSchema.statics.findMRL = async function (substance, species, sample) {
  return this.findOne({
    substance: new RegExp(`^${substance}$`, 'i'),
    species: new RegExp(`^${species}$`, 'i'),
    sample: new RegExp(`^${sample}$`, 'i'),
  });
};

module.exports = mongoose.model('MRLData', mrlDataSchema);

