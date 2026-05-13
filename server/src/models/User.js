const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: function() {
        // Email not required for DID-based users
        return !this.did;
      },
      unique: true,
      sparse: true, // Allow multiple null values
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please enter a valid email'],
    },
    password: {
      type: String,
      required: function() {
        // Password not required for Google auth or DID auth users
        return !this.googleId && !this.did;
      },
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    role: {
      type: String,
      required: function() {
        // Role not required during DID signup, will be set later
        return !this.did;
      },
      validate: {
        validator: function(value) {
          // Allow undefined/null for DID users (role will be set later)
          if (value === null || value === undefined) {
            return true;
          }
          // For defined values, check if it's in the allowed roles
          return ['farmer', 'vet', 'chemist', 'lab', 'regulator', 'retailer', 'super_admin', 'state_admin', 'district_admin'].includes(value);
        },
        message: 'Role must be one of: farmer, vet, chemist, lab, regulator, retailer, super_admin, state_admin, district_admin'
      },
    },
    phone: {
      type: String,
      trim: true,
    },
    // Admin hierarchy fields
    state: {
      type: String,
      trim: true,
      // Required for state_admin and district_admin, optional for others
    },
    district: {
      type: String,
      trim: true,
      // Required for district_admin, optional for others
    },
    // Track admin hierarchy - who created this admin
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    // Track which admin level this is assigned to
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    googleId: {
      type: String,
      sparse: true,
    },
    avatar: {
      type: String,
      default: '',
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    // Location for GeoJSON queries (for vets)
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        validate: {
          validator: function(coords) {
            // If coordinates are provided, must be [longitude, latitude] with 2 numbers
            if (!coords) return true; // Optional
            return Array.isArray(coords) && coords.length === 2 && 
                   typeof coords[0] === 'number' && typeof coords[1] === 'number';
          },
          message: 'Coordinates must be [longitude, latitude] array with 2 numbers'
        },
      },
    },
    // Availability status (for vets)
    isAvailable: {
      type: Boolean,
      default: true,
    },
    // Online status
    onlineStatus: {
      type: Boolean,
      default: false,
    },
    resetPasswordToken: String,
    resetPasswordExpire: Date,
    // DID (Decentralized Identity) fields
    did: {
      type: String,
      unique: true,
      sparse: true, // Allow multiple null values
      trim: true,
    },
    village: {
      type: String,
      trim: true,
    },
    farmerId: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    // AES Encrypted Private Key Backup (for recovery)
    encryptedPrivateKey: {
      type: String,
      trim: true,
      // This is encrypted with AES-256 using SHA256(mobile + PIN) as key
      // Server cannot decrypt it - only user with correct PIN can decrypt on device
    },
    // Face Recognition fields
    faceEnabled: {
      type: Boolean,
      default: false,
    },
    faceEmbedding: {
      type: [Number],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// Create GeoJSON index for location-based queries (sparse index - only indexes documents with valid location)
userSchema.index({ location: '2dsphere' }, { sparse: true });
// Index for DID lookup
userSchema.index({ did: 1 }, { sparse: true });
// Index for mobile lookup (for DID users)
userSchema.index({ phone: 1 }, { sparse: true });

// Hash password before saving
userSchema.pre('save', async function (next) {
  // Skip if password is not modified or doesn't exist (for DID/Google users)
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Clean up invalid location objects before saving
userSchema.pre('save', function (next) {
  // If location exists but coordinates are missing or invalid, remove location
  if (this.location) {
    if (!this.location.coordinates || 
        !Array.isArray(this.location.coordinates) || 
        this.location.coordinates.length !== 2 ||
        !this.location.type) {
      // Remove invalid location - set to undefined so it's not saved
      this.location = undefined;
    }
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

module.exports = mongoose.model('User', userSchema);

