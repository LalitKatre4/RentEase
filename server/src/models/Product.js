
const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    description: {
      type: String,
      required: true,
      trim: true
    },

    category: {
      type: String,
      enum: ['furniture', 'appliances'],
      required: true
    },

    subCategory: {
      type: String,
      required: true,
      trim: true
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

    tenureOptions: {
      type: [{
        type: Number,
        min: 1,
        validate: {
          validator: Number.isInteger,
          message: 'Tenure must be a whole number'
        }
      }],
      validate: {
        validator: function (values) {
          return values.length > 0 &&
            new Set(values).size === values.length;
        },
        message: 'Tenure options must be non-empty and unique'
      }
    },

    images: [{
      type: String,
      trim: true
    }],

    quantity: {
      type: Number,
      default: 1,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Quantity must be a whole number'
      }
    },

    rentedQuantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Rented quantity must be a whole number'
      }
    },
    damagedQuantity: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Damaged quantity must be a whole number'
      }
    },
    underRepairQuantity: {
        type: Number,
        default: 0,
        min: 0
    },
    availableQuantity: {
      type: Number,
      default: 1,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: 'Available quantity must be a whole number'
      }
    },

    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },

    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Validate stock consistency before saving
productSchema.pre('validate', function () {
  if (
  this.rentedQuantity +
  this.damagedQuantity +
  this.underRepairQuantity > this.quantity
) {
    this.invalidate(
      'damagedQuantity',
      'Rented and damaged quantity cannot exceed total quantity'
    );
  }

  if (
  this.availableQuantity !==
  this.quantity -
    this.rentedQuantity -
    this.damagedQuantity -
    this.underRepairQuantity
) {
    this.invalidate(
      'availableQuantity',
      'Available quantity must equal total quantity minus rented and damaged quantity'
    );
  }
});

const Product = mongoose.model('Product', productSchema);

module.exports = Product;
