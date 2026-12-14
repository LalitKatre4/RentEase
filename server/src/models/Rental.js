
const mongoose = require('mongoose');

const rentalSchema = new mongoose.Schema(
  {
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
    monthlyRent: {
      type: Number,
      required: true,
      min: 0
    },
    securityDeposit: {
      type: Number,
      required: true,
      min: 0
    },
        damageDeduction: {
      type: Number,
      min: 0,
      default: 0
    },
    refundableDeposit: {
      type: Number,
      min: 0,
      default: 0
    },
    depositSettlementStatus: {
      type: String,
      enum: ['pending', 'calculated'],
      default: 'pending'
    },
    depositSettledAt: {
      type: Date,
      default: null
    },
    depositDispute: {
      status: {
        type: String,
        enum: ['none', 'open', 'resolved'],
        default: 'none'
      },
      reason: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ''
      },
      raisedAt: {
        type: Date,
        default: null
      },
      originalDamageDeduction: {
        type: Number,
        min: 0,
        default: 0
      },
      decision: {
        type: String,
        enum: ['', 'upheld', 'adjusted'],
        default: ''
      },
      adminResponse: {
        type: String,
        trim: true,
        maxlength: 1000,
        default: ''
      },
      resolvedAt: {
        type: Date,
        default: null
      },
      resolvedBy: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        default: null
      }
    },
    tenureMonths: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: 'Tenure must be a whole number'
      }
    },
        extensionHistory: {
        type: [{
          previousEndDate: {
            type: Date,
            required: true
          },
          newEndDate: {
            type: Date,
            required: true
          },
          additionalMonths: {
            type: Number,
            required: true,
            min: 1
          },
          additionalRent: {
            type: Number,
            required: true,
            min: 0
          },
          paymentStatus: {
            type: String,
            enum: ['pending', 'paid'],
            default: 'pending'
          },
          requestedAt: {
            type: Date,
            default: Date.now
          }
        }],
        default: []
      },
    startDate: {
      type: Date,
      required: true
    },
    endDate: {
      type: Date,
      required: true,
      validate: {
        validator: function (value) {
          const startDate = this instanceof mongoose.Query
            ? this.get('startDate')
            : this.startDate;

          return startDate ? value > startDate : true;
        },
        message: 'End date must be after start date'
      }
    },
    status: {
      type: String,
      enum: ['active', 'completed'],
      default: 'active'
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

// One rental per order product
rentalSchema.index(
  { order: 1, product: 1 },
  { unique: true }
);

// Customer rental history
rentalSchema.index({ customer: 1, createdAt: -1 });

// Vendor rental management
rentalSchema.index({ vendor: 1, status: 1, createdAt: -1 });

const Rental = mongoose.model('Rental', rentalSchema);

module.exports = Rental;
