const mongoose = require('mongoose');

const maintenanceSchema = new mongoose.Schema(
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
    issueType: {
      type: String,
      enum: [
        'damage',
        'malfunction',
        'repair',
        'other'
      ],
      required: true
    },
    description: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 1000
    },
    status: {
      type: String,
      enum: [
        'requested',
        'accepted',
        'rejected',
        'in_progress',
        'resolved'
      ],
      default: 'requested'
    },
    vendorResponse: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ''
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    respondedAt: {
      type: Date,
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// Customer maintenance history
maintenanceSchema.index({
  customer: 1,
  createdAt: -1
});

// Vendor maintenance management
maintenanceSchema.index({
  vendor: 1,
  status: 1,
  createdAt: -1
});

// Rental maintenance history
maintenanceSchema.index({
  rental: 1,
  createdAt: -1
});

// Prevent multiple unresolved requests for the same rental
maintenanceSchema.index(
  { rental: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: {
        $in: ['requested', 'accepted', 'in_progress']
      }
    }
  }
);

const Maintenance = mongoose.model(
  'Maintenance',
  maintenanceSchema
);

module.exports = Maintenance;