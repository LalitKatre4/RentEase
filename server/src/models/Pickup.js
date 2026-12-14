
const mongoose = require('mongoose');

const pickupSchema = new mongoose.Schema(
  {
    rental: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Rental',
      required: true
    },
    order: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Order',
      required: true
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    productName: {
      type: String,
      required: true,
      trim: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number'
      }
    },
    requestedAt: {
      type: Date,
      required: true,
      default: Date.now
    },
    scheduledDate: {
      type: Date,
      default: null
    },
    status: {
      type: String,
      enum: [
        'requested',
        'scheduled',
        'picked_up',
        'received'
      ],
      default: 'requested'
    },
    pickedUpAt: {
      type: Date,
      default: null
    },
    receivedAt: {
      type: Date,
      default: null
    },

    // Return inspection details
    condition: {
      type: String,
      enum: ['good', 'damaged', 'missing_parts'],
      default: null
    },
    damageDescription: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    missingPartsDescription: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    inspectionNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    damageAmount: {
      type: Number,
      min: 0,
      default: 0,
      validate: {
        validator: Number.isFinite,
        message: 'Damage amount must be a valid number'
      }
    },
    inspectedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    inspectedAt: {
      type: Date,
      default: null
    },

    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    }
  },
  { timestamps: true }
);

// One pickup record per rental
pickupSchema.index(
  { rental: 1 },
  { unique: true }
);

// Vendor pickup management
pickupSchema.index({
  vendor: 1,
  status: 1,
  scheduledDate: 1
});

// Customer pickup history
pickupSchema.index({
  customer: 1,
  createdAt: -1
});

// Admin pickup management
pickupSchema.index({
  status: 1,
  scheduledDate: 1
});

// Damage inspection records
pickupSchema.index({
  condition: 1,
  inspectedAt: -1
});

const Pickup = mongoose.model('Pickup', pickupSchema);

module.exports = Pickup;
