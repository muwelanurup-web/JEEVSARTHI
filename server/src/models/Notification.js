const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null means broadcast to all users of a role
    },
    type: {
      type: String,
      required: true,
      enum: [
        'test_order',
        'test_status_update',
        'lab_report_ready',
        'consultation_request',
        'consultation_accepted',
        'alert',
        'treatment',
        'mrl_violation',
      ],
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    data: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    read: {
      type: Boolean,
      default: false,
    },
    readAt: {
      type: Date,
    },
    urgency: {
      type: String,
      enum: ['low', 'normal', 'high', 'emergency'],
      default: 'normal',
    },
  },
  {
    timestamps: true,
  }
);

// Indexes
notificationSchema.index({ userId: 1, read: 1, createdAt: -1 });
notificationSchema.index({ type: 1, createdAt: -1 });

module.exports = mongoose.model('Notification', notificationSchema);

