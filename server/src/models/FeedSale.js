const mongoose = require('mongoose');

const feedSaleSchema = new mongoose.Schema(
  {
    retailerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Retailer ID is required'],
    },
    shopId: {
      type: String,
      required: [true, 'Shop ID is required'],
      trim: true,
    },
    farmerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Farmer ID is required'],
    },
    farmerName: {
      type: String,
      required: [true, 'Farmer name is required'],
      trim: true,
    },
    farmerPhone: {
      type: String,
      trim: true,
    },
    farmerCardId: {
      type: String,
      trim: true,
    },
    // Animal information (autofilled from system)
    animalCount: {
      type: Number,
      default: 0,
    },
    animalTypes: [{
      type: String,
      enum: ['cow', 'buffalo', 'goat', 'poultry', 'other'],
    }],
    // Feed Information
    feedType: {
      type: String,
      required: [true, 'Feed type is required'],
      enum: ['cattle_feed', 'poultry_feed', 'goat_feed', 'other'],
      default: 'cattle_feed',
    },
    brandSupplier: {
      type: String,
      required: [true, 'Brand/Supplier name is required'],
      trim: true,
    },
    quantitySold: {
      type: Number,
      required: [true, 'Quantity sold is required'],
      min: 0,
    },
    quantityUnit: {
      type: String,
      enum: ['kg', 'g', 'ton'],
      default: 'kg',
    },
    dateOfSale: {
      type: Date,
      required: [true, 'Date of sale is required'],
      default: Date.now,
    },
    // Feed Quality/Source Indicators
    feedSource: {
      type: String,
      required: [true, 'Feed source is required'],
      enum: ['certified_manufacturer', 'local_supplier', 'unknown'],
      default: 'certified_manufacturer',
    },
    stockAge: {
      type: String,
      required: [true, 'Stock age is required'],
      enum: ['fresh', 'medium', 'old'],
      default: 'fresh',
    },
    hasSmellMold: {
      type: Boolean,
      default: false,
    },
    // System Auto-Calculated Fields
    feedRiskScore: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    contaminationProbability: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    expectedAMRImpact: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'low',
    },
    preferredSamplingSuggestion: {
      type: String,
      trim: true,
      default: '',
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

// Indexes for faster queries
feedSaleSchema.index({ retailerId: 1, dateOfSale: -1 });
feedSaleSchema.index({ farmerId: 1, dateOfSale: -1 });
feedSaleSchema.index({ shopId: 1 });

module.exports = mongoose.model('FeedSale', feedSaleSchema);

