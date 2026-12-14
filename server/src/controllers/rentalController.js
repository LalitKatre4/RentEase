
const mongoose = require('mongoose');
const Rental = require('../models/Rental');
const User = require('../models/User');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Pickup = require('../models/Pickup');

const validStatuses = ['active', 'completed'];

// Calculate rental end date using calendar months
const calculateRentalEndDate = (startDate, months) => {
  const result = new Date(startDate);
  const originalDay = result.getUTCDate();

  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);

  const lastDay = new Date(
    Date.UTC(
      result.getUTCFullYear(),
      result.getUTCMonth() + 1,
      0
    )
  ).getUTCDate();

  result.setUTCDate(Math.min(originalDay, lastDay));

  return result;
};
// Validate pagination and common filters
const validateRentalQuery = (query) => {
  const allowedFilters = ['status', 'search', 'dispute', 'page', 'limit'];

  const invalidFilters = Object.keys(query).filter(
    key => !allowedFilters.includes(key)
  );

  if (invalidFilters.length > 0) {
    return { error: 'Invalid query parameter' };
  }

  const {
    status,
    search,
    dispute,
    page = '1',
    limit = '10'
  } = query;

  if (status && !validStatuses.includes(status)) {
    return { error: 'Invalid rental status' };
  }

  if (dispute && !['open', 'resolved'].includes(dispute)) {
    return { error: 'Invalid dispute filter' };
  }

  if (
    typeof page !== 'string' ||
    typeof limit !== 'string' ||
    !/^[1-9]\d*$/.test(page) ||
    !/^[1-9]\d*$/.test(limit)
  ) {
    return { error: 'Invalid pagination values' };
  }

  const currentPage = Number(page);
  const pageSize = Number(limit);
  const skip = (currentPage - 1) * pageSize;

  if (
    !Number.isSafeInteger(currentPage) ||
    !Number.isSafeInteger(pageSize) ||
    pageSize > 100 ||
    !Number.isSafeInteger(skip)
  ) {
    return { error: 'Invalid pagination values' };
  }

  if (
    search !== undefined &&
    (
      typeof search !== 'string' ||
      search.trim().length < 1 ||
      search.trim().length > 100
    )
  ) {
    return {
      error: 'Search must contain 1 to 100 characters'
    };
  }

  return {
    status,
    dispute,
    search: search?.trim(),
    currentPage,
    pageSize,
    skip
  };
};

// Common rental listing response
const fetchRentals = async (filter, pagination, res) => {
  const { currentPage, pageSize, skip } = pagination;

  const [rentals, total] = await Promise.all([
    Rental.find(filter)
      .populate('order', 'status paymentStatus')
      .populate('customer', 'name phone')
      .populate('vendor', 'name phone')
      .populate('product', 'name images category subCategory tenureOptions')
      .sort({ startDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(pageSize),

    Rental.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    total,
    page: currentPage,
    limit: pageSize,
    totalPages: Math.ceil(total / pageSize),
    rentals
  });
};

// @desc    Get customer's rental history
// @route   GET /api/rentals/my-rentals
// @access  Customer only

const getMyRentals = async (req, res) => {
  try {
    const pagination = validateRentalQuery(req.query);

    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error
      });
    }

    const filter = {
      customer: req.user._id
    };

    if (pagination.status) {
      filter.status = pagination.status;
    }

    if (pagination.search) {
      const escapedSearch = pagination.search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.productName = {
        $regex: escapedSearch,
        $options: 'i'
      };
    }

    return await fetchRentals(filter, pagination, res);

  } catch (error) {
    console.error('Get customer rentals error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your rentals'
    });
  }
};

// @desc    Get vendor's rentals
// @route   GET /api/rentals/vendor
// @access  Vendor only

const getVendorRentals = async (req, res) => {
  try {
    const pagination = validateRentalQuery(req.query);

    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error
      });
    }

    const filter = {
      vendor: req.user._id
    };

    if (pagination.status) {
      filter.status = pagination.status;
    }

    if (pagination.search) {
      const escapedSearch = pagination.search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.productName = {
        $regex: escapedSearch,
        $options: 'i'
      };
    }

    return await fetchRentals(filter, pagination, res);

  } catch (error) {
    console.error('Get vendor rentals error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch vendor rentals'
    });
  }
};

// @desc    Get all platform rentals
// @route   GET /api/rentals/admin
// @access  Admin only

const getAllRentals = async (req, res) => {
  try {
    const pagination = validateRentalQuery(req.query);

    if (pagination.error) {
      return res.status(400).json({
        success: false,
        message: pagination.error
      });
    }

    const filter = {};

    if (pagination.status) {
      filter.status = pagination.status;
    }

    if (pagination.dispute) {
      filter['depositDispute.status'] = pagination.dispute;
    }

    if (pagination.search) {
      const escapedSearch = pagination.search.replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      const matchingUsers = await User.find({
        role: { $in: ['customer', 'vendor'] },
        $or: [
          { name: { $regex: escapedSearch, $options: 'i' } },
          { email: { $regex: escapedSearch, $options: 'i' } }
        ]
      }).select('_id');

      const matchingUserIds = matchingUsers.map(user => user._id);

      filter.$or = [
        {
          productName: {
            $regex: escapedSearch,
            $options: 'i'
          }
        },
        { customer: { $in: matchingUserIds } },
        { vendor: { $in: matchingUserIds } }
      ];
    }

    return await fetchRentals(filter, pagination, res);

  } catch (error) {
    console.error('Get all rentals error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch platform rentals'
    });
  }
};

// @desc    Get rental details
// @route   GET /api/rentals/:id
// @access  Rental owner or Admin

const getRentalById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    const filter = { _id: id };

    if (req.user.role === 'customer') {
      filter.customer = req.user._id;
    } else if (req.user.role === 'vendor') {
      filter.vendor = req.user._id;
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const rental = await Rental.findOne(filter)
      .populate('order', 'status paymentStatus')
      .populate('customer', 'name phone')
      .populate('vendor', 'name phone')
      .populate('product', 'name images category subCategory tenureOptions')

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Rental not found'
      });
    }

    return res.status(200).json({
      success: true,
      rental
    });

  } catch (error) {
    console.error('Get rental details error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch rental details'
    });
  }
};

// @desc    Mark an active rental as completed
// @route   PATCH /api/rentals/admin/:id/complete
// @access  Admin only


const completeRental = async (req, res) => {
  let session;
  const { id } = req.params;

  try {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    session = await mongoose.startSession();

    let completedRental = null;
    let orderCompleted = false;

    await session.withTransaction(async () => {
      // Verify pickup has been received and inspected
      const receivedPickup = await Pickup.findOne({
        rental: id,
        status: 'received',
        condition: {
          $in: ['good', 'damaged', 'missing_parts']
        }
      }).session(session);

      if (!receivedPickup) {
        throw new Error('PICKUP_NOT_INSPECTED');
      }
            const activeRental = await Rental.findOne({
        _id: id,
        status: 'active'
      }).session(session);

      if (!activeRental) {
        throw new Error('RENTAL_NOT_ACTIVE');
      }

      const totalSecurityDeposit =
        activeRental.securityDeposit * activeRental.quantity;

      const damageDeduction = Number(
        receivedPickup.damageAmount || 0
      );

      if (
        !Number.isFinite(damageDeduction) ||
        damageDeduction < 0 ||
        damageDeduction > totalSecurityDeposit
      ) {
        throw new Error('INVALID_DEPOSIT_SETTLEMENT');
      }

      const refundableDeposit =
        totalSecurityDeposit - damageDeduction;
      // Atomically complete only an active rental
      completedRental = await Rental.findOneAndUpdate(
        {
          _id: id,
          status: 'active'
        },
                {
          $set: {
            status: 'completed',
            completedAt: new Date(),
            damageDeduction,
            refundableDeposit,
            depositSettlementStatus: 'calculated',
            depositSettledAt: new Date()
          }
        },
        {
          returnDocument: 'after',
          runValidators: true,
          session
        }
      );

      if (!completedRental) {
        throw new Error('RENTAL_NOT_ACTIVE');
      }

      // Restore inventory according to inspected condition
      const inventoryUpdate = {
        $inc: {
          rentedQuantity: -completedRental.quantity
        }
      };

      if (receivedPickup.condition === 'good') {
        inventoryUpdate.$inc.availableQuantity =
          completedRental.quantity;
      } else {
        inventoryUpdate.$inc.damagedQuantity =
          completedRental.quantity;
      }

      const restoredProduct = await Product.findOneAndUpdate(
        {
          _id: completedRental.product,
          rentedQuantity: {
            $gte: completedRental.quantity
          }
        },
        inventoryUpdate,
        {
          returnDocument: 'after',
          runValidators: true,
          session
        }
      );

      if (!restoredProduct) {
        throw new Error('INVENTORY_RESTORE_FAILED');
      }

      // Complete parent order only when all rentals are completed
      const activeRentals = await Rental.countDocuments({
        order: completedRental.order,
        status: 'active'
      }).session(session);

      if (activeRentals === 0) {
        const updatedOrder = await Order.findOneAndUpdate(
          {
            _id: completedRental.order,
            status: 'active'
          },
          {
            $set: {
              status: 'completed'
            }
          },
          {
            returnDocument: 'after',
            session
          }
        );

        orderCompleted = Boolean(updatedOrder);
      }
    });

    return res.status(200).json({
      success: true,
      message: 'Rental completed successfully',
      orderCompleted,
      rental: completedRental
    });

  } catch (error) {
    if (error.message === 'PICKUP_NOT_INSPECTED') {
      return res.status(409).json({
        success: false,
        message: 'Pickup must be received and product condition must be inspected before completing this rental'
      });
    }

      if (error.message === 'INVALID_DEPOSIT_SETTLEMENT') {
      return res.status(409).json({
        success: false,
        message: 'Invalid damage deduction. Deposit settlement could not be calculated.'
      });
    }

    if (error.message === 'RENTAL_NOT_ACTIVE') {
      const existingRental = await Rental.findById(id).select('status');

      if (!existingRental) {
        return res.status(404).json({
          success: false,
          message: 'Rental not found'
        });
      }

      return res.status(409).json({
        success: false,
        message: 'Only active rentals can be completed'
      });
    }

    if (error.message === 'INVENTORY_RESTORE_FAILED') {
      return res.status(409).json({
        success: false,
        message: 'Unable to restore product inventory. Please verify stock records.'
      });
    }

    console.error('Complete rental error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to complete rental'
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// @desc    Extend an active rental
// @route   PATCH /api/rentals/:id/extend
// @access  Customer only


const extendRental = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !Object.hasOwn(req.body, 'additionalMonths')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide additionalMonths only'
      });
    }

    const { additionalMonths } = req.body;

    if (
      !Number.isSafeInteger(additionalMonths) ||
      additionalMonths < 1
    ) {
      return res.status(400).json({
        success: false,
        message: 'Additional months must be a positive whole number'
      });
    }

    const rental = await Rental.findOne({
      _id: id,
      customer: req.user._id,
      status: 'active'
    });

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Active rental not found'
      });
    }

    if (rental.endDate <= new Date()) {
      return res.status(409).json({
        success: false,
        message: 'Expired rentals cannot be extended'
      });
    }

    // A rental cannot be extended once a return has been requested
    const existingPickup = await Pickup.exists({ rental: rental._id });

    if (existingPickup) {
      return res.status(409).json({
        success: false,
        message: 'A return has already been requested for this rental, so it cannot be extended'
      });
    }

    const product = await Product.findById(rental.product)
      .select('tenureOptions');

    if (
      !product ||
      !product.tenureOptions.includes(additionalMonths)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Selected extension period is not allowed'
      });
    }

    const previousEndDate = rental.endDate;
    const newEndDate = calculateRentalEndDate(
      previousEndDate,
      additionalMonths
    );

    const additionalRent =
      rental.monthlyRent *
      rental.quantity *
      additionalMonths;

    const updatedRental = await Rental.findOneAndUpdate(
      {
        _id: id,
        customer: req.user._id,
        status: 'active',
        startDate: rental.startDate,
        endDate: previousEndDate,
        tenureMonths: rental.tenureMonths
      },
            {
        $set: {
          endDate: newEndDate,
          tenureMonths: rental.tenureMonths + additionalMonths
        },
        $push: {
          extensionHistory: {
            previousEndDate,
            newEndDate,
            additionalMonths,
            additionalRent,
            paymentStatus: 'pending'
          }
        }
      },
      {
        new: true,
        runValidators: true,
        context: 'query'
      }
    );

    if (!updatedRental) {
      return res.status(409).json({
        success: false,
        message: 'Rental was updated by another request. Please refresh and try again.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Rental extended successfully. Additional payment is pending.',
      rental: updatedRental,
      extension: updatedRental.extensionHistory[
        updatedRental.extensionHistory.length - 1
      ]
    });

  } catch (error) {
    console.error('Extend rental error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to extend rental'
    });
  }
};



// @desc    Raise a dispute against a damage deduction
// @route   PATCH /api/rentals/:id/dispute
// @access  Customer only

const raiseDepositDispute = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !Object.hasOwn(req.body, 'reason')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide reason only'
      });
    }

    const reason =
      typeof req.body.reason === 'string' ? req.body.reason.trim() : '';

    if (reason.length < 10 || reason.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Dispute reason must contain 10 to 1000 characters'
      });
    }

    const rental = await Rental.findOne({
      _id: id,
      customer: req.user._id
    });

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Rental not found'
      });
    }

    if (
      rental.status !== 'completed' ||
      rental.depositSettlementStatus !== 'calculated'
    ) {
      return res.status(409).json({
        success: false,
        message: 'Deposit settlement is not available for this rental yet'
      });
    }

    if (!(rental.damageDeduction > 0)) {
      return res.status(409).json({
        success: false,
        message: 'There is no damage deduction to dispute'
      });
    }

    const updatedRental = await Rental.findOneAndUpdate(
      {
        _id: id,
        customer: req.user._id,
        status: 'completed',
        depositSettlementStatus: 'calculated',
        'depositDispute.status': { $in: ['none', null] }
      },
      {
        $set: {
          'depositDispute.status': 'open',
          'depositDispute.reason': reason,
          'depositDispute.raisedAt': new Date(),
          'depositDispute.originalDamageDeduction': rental.damageDeduction,
          'depositDispute.decision': '',
          'depositDispute.adminResponse': ''
        }
      },
      { new: true, runValidators: true }
    );

    if (!updatedRental) {
      return res.status(409).json({
        success: false,
        message: 'A dispute has already been raised for this rental'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Dispute submitted. The admin will review the damage deduction.',
      rental: updatedRental
    });

  } catch (error) {
    console.error('Raise deposit dispute error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to submit dispute'
    });
  }
};

// @desc    Resolve a deposit dispute
// @route   PATCH /api/rentals/admin/:id/dispute
// @access  Admin only

const resolveDepositDispute = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    const allowedFields = ['decision', 'adminResponse', 'damageDeduction'];

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).some(key => !allowedFields.includes(key))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only decision, adminResponse and damageDeduction are allowed'
      });
    }

    const { decision, damageDeduction } = req.body;

    if (!['upheld', 'adjusted'].includes(decision)) {
      return res.status(400).json({
        success: false,
        message: 'Decision must be upheld or adjusted'
      });
    }

    const adminResponse =
      typeof req.body.adminResponse === 'string'
        ? req.body.adminResponse.trim()
        : '';

    if (adminResponse.length < 3 || adminResponse.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Admin response must contain 3 to 1000 characters'
      });
    }

    const rental = await Rental.findById(id);

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Rental not found'
      });
    }

    if (rental.depositDispute?.status !== 'open') {
      return res.status(409).json({
        success: false,
        message: 'There is no open dispute for this rental'
      });
    }

    const totalDeposit = rental.securityDeposit * rental.quantity;
    let newDeduction = rental.damageDeduction;

    if (decision === 'adjusted') {
      if (
        typeof damageDeduction !== 'number' ||
        !Number.isFinite(damageDeduction) ||
        damageDeduction < 0 ||
        damageDeduction >= rental.damageDeduction
      ) {
        return res.status(400).json({
          success: false,
          message: 'Adjusted deduction must be a number lower than the current deduction'
        });
      }

      newDeduction = damageDeduction;
    } else if (damageDeduction !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'damageDeduction is only allowed when the decision is adjusted'
      });
    }

    const updatedRental = await Rental.findOneAndUpdate(
      { _id: id, 'depositDispute.status': 'open' },
      {
        $set: {
          damageDeduction: newDeduction,
          refundableDeposit: totalDeposit - newDeduction,
          'depositDispute.status': 'resolved',
          'depositDispute.decision': decision,
          'depositDispute.adminResponse': adminResponse,
          'depositDispute.resolvedAt': new Date(),
          'depositDispute.resolvedBy': req.user._id
        }
      },
      { new: true, runValidators: true }
    );

    if (!updatedRental) {
      return res.status(409).json({
        success: false,
        message: 'This dispute was already resolved'
      });
    }

    return res.status(200).json({
      success: true,
      message:
        decision === 'adjusted'
          ? 'Dispute resolved. The damage deduction was reduced.'
          : 'Dispute resolved. The original deduction stands.',
      rental: updatedRental
    });

  } catch (error) {
    console.error('Resolve deposit dispute error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to resolve dispute'
    });
  }
};

module.exports = {
  getMyRentals,
  getVendorRentals,
  getAllRentals,
  getRentalById,
  completeRental,
  extendRental,
  raiseDepositDispute,
  resolveDepositDispute
};
