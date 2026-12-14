
const mongoose = require('mongoose');
const Repair = require('../models/Repair');
const Product = require('../models/Product');

// Create repair request
const createRepair = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { quantity, issueDescription } = req.body;

    if (
      !Number.isInteger(quantity) ||
      quantity < 1 ||
      typeof issueDescription !== 'string' ||
      !issueDescription.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid quantity and issue description are required'
      });
    }

    let repair;

    await session.withTransaction(async () => {
      const product = await Product.findById(req.params.id).session(session);

      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      if (
        req.user.role !== 'admin' &&
        product.vendor.toString() !== req.user._id.toString()
      ) {
        throw new Error('FORBIDDEN');
      }

      if (product.damagedQuantity < quantity) {
        throw new Error('INSUFFICIENT_DAMAGED_STOCK');
      }

      const updatedProduct = await Product.findOneAndUpdate(
        {
          _id: product._id,
          damagedQuantity: { $gte: quantity }
        },
        {
          $inc: {
            damagedQuantity: -quantity,
            underRepairQuantity: quantity
          }
        },
        {
          new: true,
          runValidators: true,
          session
        }
      );

      if (!updatedProduct) {
        throw new Error('INSUFFICIENT_DAMAGED_STOCK');
      }

      [repair] = await Repair.create(
        [{
          product: product._id,
          vendor: product.vendor,
          quantity,
          issueDescription: issueDescription.trim(),
          requestedBy: req.user._id
        }],
        { session }
      );
    });

    return res.status(201).json({
      success: true,
      message: 'Repair request created successfully',
      repair
    });
  } catch (error) {
    const errors = {
      PRODUCT_NOT_FOUND: [404, 'Product not found'],
      FORBIDDEN: [403, 'You can only repair your own products'],
      INSUFFICIENT_DAMAGED_STOCK: [409, 'Insufficient damaged stock available']
    };

    const [status, message] = errors[error.message] || [
      500,
      'Unable to create repair request'
    ];

    console.error('Create repair error:', error.message);

    return res.status(status).json({ success: false, message });
  } finally {
    await session.endSession();
  }
};

// Get repair requests
const getRepairs = async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === 'vendor') {
      filter.vendor = req.user._id;
    }

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const repairs = await Repair.find(filter)
      .populate('product', 'name images category')
      .populate('vendor', 'name email')
      .populate('requestedBy', 'name email')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: repairs.length,
      repairs
    });
  } catch (error) {
    console.error('Get repairs error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch repair requests'
    });
  }
};

// Update repair status
const updateRepairStatus = async (req, res) => {
  const session = await mongoose.startSession();

  try {
    const { status, repairNotes, repairCost } = req.body;

    const allowedStatuses = ['in_progress', 'completed', 'cancelled'];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid repair status'
      });
    }

    if (
      repairNotes !== undefined &&
      (typeof repairNotes !== 'string' || repairNotes.length > 1000)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid repair notes'
      });
    }

    if (
      repairCost !== undefined &&
      (
        typeof repairCost !== 'number' ||
        !Number.isFinite(repairCost) ||
        repairCost < 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Repair cost must be a valid non-negative number'
      });
    }

    let updatedRepair;

    await session.withTransaction(async () => {
      const repair = await Repair.findById(req.params.id).session(session);

      if (!repair) {
        throw new Error('REPAIR_NOT_FOUND');
      }

      if (
        req.user.role !== 'admin' &&
        repair.vendor.toString() !== req.user._id.toString()
      ) {
        throw new Error('FORBIDDEN');
      }

      if (['completed', 'cancelled'].includes(repair.status)) {
        throw new Error('REPAIR_ALREADY_CLOSED');
      }

      if (
        status === 'completed' &&
        repair.status !== 'in_progress'
      ) {
        throw new Error('REPAIR_NOT_STARTED');
      }

      const product = await Product.findById(repair.product).session(session);

      if (!product) {
        throw new Error('PRODUCT_NOT_FOUND');
      }

      if (status === 'completed') {
        const restoredProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            underRepairQuantity: { $gte: repair.quantity }
          },
          {
            $inc: {
              underRepairQuantity: -repair.quantity,
              availableQuantity: repair.quantity
            }
          },
          {
            new: true,
            runValidators: true,
            session
          }
        );

        if (!restoredProduct) {
          throw new Error('REPAIR_STOCK_MISMATCH');
        }

        repair.completedAt = new Date();
      }

      if (status === 'cancelled') {
        const restoredProduct = await Product.findOneAndUpdate(
          {
            _id: product._id,
            underRepairQuantity: { $gte: repair.quantity }
          },
          {
            $inc: {
              underRepairQuantity: -repair.quantity,
              damagedQuantity: repair.quantity
            }
          },
          {
            new: true,
            runValidators: true,
            session
          }
        );

        if (!restoredProduct) {
          throw new Error('REPAIR_STOCK_MISMATCH');
        }
      }

      repair.status = status;
      repair.updatedBy = req.user._id;

      if (repairNotes !== undefined) {
        repair.repairNotes = repairNotes.trim();
      }

      if (repairCost !== undefined) {
        repair.repairCost = repairCost;
      }

      await repair.save({ session });
      updatedRepair = repair;
    });

    return res.status(200).json({
      success: true,
      message: 'Repair status updated successfully',
      repair: updatedRepair
    });
  } catch (error) {
    const errors = {
      REPAIR_NOT_FOUND: [404, 'Repair request not found'],
      PRODUCT_NOT_FOUND: [404, 'Product not found'],
      FORBIDDEN: [403, 'You cannot manage this repair request'],
      REPAIR_ALREADY_CLOSED: [409, 'This repair request is already closed'],
      REPAIR_NOT_STARTED: [409, 'Start the repair before completing it'],
      REPAIR_STOCK_MISMATCH: [409, 'Repair stock is inconsistent']
    };

    const [status, message] = errors[error.message] || [
      500,
      'Unable to update repair status'
    ];

    console.error('Update repair error:', error.message);

    return res.status(status).json({ success: false, message });
  } finally {
    await session.endSession();
  }
};

module.exports = {
  createRepair,
  getRepairs,
  updateRepairStatus
};
