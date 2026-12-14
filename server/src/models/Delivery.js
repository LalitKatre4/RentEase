
const mongoose = require('mongoose');

// Snapshot of the customer's delivery address
const deliveryAddressSchema = new mongoose.Schema(
  {
    fullName: {
      type: String,
      required: true,
      trim: true
    },
    phone: {
      type: String,
      required: true,
      trim: true
    },
    addressLine: {
      type: String,
      required: true,
      trim: true
    },
    city: {
      type: String,
      required: true,
      trim: true
    },
    state: {
      type: String,
      required: true,
      trim: true
    },
    postalCode: {
      type: String,
      required: true,
      trim: true
    }
  },
  { _id: false }
);

// Products assigned to this vendor's delivery
const deliveryItemSchema = new mongoose.Schema(
  {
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
    }
  },
  { _id: false }
);

const deliverySchema = new mongoose.Schema(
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
    items: {
      type: [deliveryItemSchema],
      required: true,
      validate: {
        validator: function (items) {
          return items.length > 0;
        },
        message: 'Delivery must contain at least one item'
      }
    },
    deliveryAddress: {
      type: deliveryAddressSchema,
      required: true
    },
    scheduledDate: {
      type: Date,
      required: true
    },
    status: {
      type: String,
      enum: [
        'scheduled',
        'out_for_delivery',
        'delivered'
      ],
      default: 'scheduled'
    },
    dispatchedAt: {
      type: Date,
      default: null
    },
    deliveredAt: {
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

// One delivery per vendor for each order
deliverySchema.index(
  { order: 1, vendor: 1 },
  { unique: true }
);

// Vendor delivery management
deliverySchema.index({
  vendor: 1,
  status: 1,
  scheduledDate: 1
});

// Customer delivery history
deliverySchema.index({
  customer: 1,
  createdAt: -1
});

// Admin delivery management
deliverySchema.index({
  status: 1,
  scheduledDate: 1
});

const Delivery = mongoose.model('Delivery', deliverySchema);

module.exports = Delivery;
