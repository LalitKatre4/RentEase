
const mongoose = require('mongoose');

const serviceAreaSchema = new mongoose.Schema(
  {
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      trim: true,
      match: [/^[1-9][0-9]{5}$/, 'Enter a valid 6-digit Indian pincode']
    },

    isActive: {
      type: Boolean,
      default: true
    },

    deliveryAvailable: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Prevent duplicate city-state-pincode entries
serviceAreaSchema.index(
  { city: 1, state: 1, pincode: 1 },
  { unique: true }
);

const ServiceArea = mongoose.model('ServiceArea', serviceAreaSchema);

module.exports = ServiceArea;
