const mongoose = require('mongoose');

const newsSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    fullDescription: {
      type: String,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: ['scheme', 'drug', 'disease', 'general'],
      lowercase: true,
    },
    imageUrl: {
      type: String,
      required: [true, 'Image URL is required'],
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
    },
    tags: [
      {
        type: String,
        trim: true,
      },
    ],
    priority: {
      type: Number,
      default: 0,
    },
    isAnnouncement: {
      type: Boolean,
      default: false,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

// Indexes for better performance
newsSchema.index({ category: 1, status: 1, createdAt: -1 });
newsSchema.index({ title: 'text', description: 'text' });
newsSchema.index({ priority: -1, createdAt: -1 });
newsSchema.index({ status: 1, createdAt: -1 });
newsSchema.index({ isAnnouncement: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model('News', newsSchema);

