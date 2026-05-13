const mongoose = require('mongoose');
const crypto = require('crypto');

const animalHealthCardSchema = new mongoose.Schema(
  {
    animalId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Animal',
      required: [true, 'Animal ID is required'],
      unique: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    qrCodeValue: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    animalUniqueCode: {
      type: String,
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    lastScannedAt: {
      type: Date,
    },
    scanCount: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Generate QR code value before saving
animalHealthCardSchema.pre('save', async function(next) {
  if (!this.qrCodeValue) {
    // Generate unique QR code value
    // Format: AHC-{animalId}-{timestamp}-{random}
    const random = crypto.randomBytes(4).toString('hex');
    this.qrCodeValue = `AHC-${this.animalId.toString()}-${Date.now()}-${random}`;
  }
  next();
});

// Indexes
animalHealthCardSchema.index({ qrCodeValue: 1 });
animalHealthCardSchema.index({ animalId: 1 });
animalHealthCardSchema.index({ farmerId: 1 });

module.exports = mongoose.model('AnimalHealthCard', animalHealthCardSchema);

