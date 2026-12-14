
const mongoose = require('mongoose');

const repairSchema = new mongoose.Schema(
  {
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    quantity: {
      type: Number,
      required: true,
      min: 1
    },
    issueDescription: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000
    },
    repairNotes: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ''
    },
    repairCost: {
      type: Number,
      min: 0,
      default: 0
    },
    status: {
      type: String,
      enum: ['requested', 'in_progress', 'completed', 'cancelled'],
      default: 'requested'
    },
    requestedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    completedAt: {
      type: Date,
      default: null
    }
  },
  { timestamps: true }
);

repairSchema.index({ product: 1, createdAt: -1 });
repairSchema.index({ vendor: 1, status: 1 });
repairSchema.index({ status: 1, createdAt: -1 });

module.exports = mongoose.model('Repair', repairSchema);
