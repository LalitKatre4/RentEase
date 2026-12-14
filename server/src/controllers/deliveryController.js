const mongoose = require('mongoose');
const Delivery = require('../models/Delivery');
const Order = require('../models/Order');
const Rental = require('../models/Rental');
const Product = require('../models/Product');
const calculateRentalEndDate = require('../utils/rentalDates');

// @desc    Get customer's deliveries
// @route   GET /api/deliveries/my-deliveries
// @access  Customer only

const getMyDeliveries = async (req, res) => {
  try {
      const allowedQueryKeys = ['status', 'search', 'page', 'limit'];

  const invalidKeys = Object.keys(req.query).filter(
    key => !allowedQueryKeys.includes(key)
  );

  if (invalidKeys.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Invalid query parameters',
      invalidKeys
    });
  }

    const { status, search } = req.query;

if (
  (status !== undefined && typeof status !== 'string') ||
  (search !== undefined && typeof search !== 'string')
) {
  return res.status(400).json({
    success: false,
    message: 'Invalid query parameter format'
  });
}

const page = req.query.page === undefined ? 1 : Number(req.query.page);
const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

  if (
    !Number.isSafeInteger(page) ||
    !Number.isSafeInteger(limit) ||
    page < 1 ||
    limit < 1 ||
    limit > 100
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid pagination parameters'
    });
  }

  if (
    status &&
    !['scheduled', 'out_for_delivery', 'delivered'].includes(status)
  ) {
    return res.status(400).json({
      success: false,
      message: 'Invalid delivery status'
    });
  }

  if (search !== undefined && (
    search.trim().length < 1 || search.trim().length > 100
  )) {
    return res.status(400).json({
      success: false,
      message: 'Search must be between 1 and 100 characters'
    });
  }
    const filter = {
  customer: req.user._id
};

if (status) {
  filter.status = status;
}

if (search !== undefined) {
  const escapedSearch = search.trim().replace(
    /[.*+?^${}()|[\]\\]/g,
    '\\$&'
  );

  filter.$or = [
    { 'items.productName': { $regex: escapedSearch, $options: 'i' } },
    { 'deliveryAddress.city': { $regex: escapedSearch, $options: 'i' } },
    { 'deliveryAddress.state': { $regex: escapedSearch, $options: 'i' } }
  ];
}

  const skip = (page - 1) * limit;

  const [deliveries, total] = await Promise.all([
    Delivery.find(filter)
      .populate('order', 'status deliveryDate')
      .populate('items.product', 'name images')
      .sort({ scheduledDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),

    Delivery.countDocuments(filter)
  ]);

  return res.status(200).json({
    success: true,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    deliveries
  });

  } catch (error) {
    console.error('Get customer deliveries error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch deliveries'
    });
  }
};
// @desc    Get vendor's deliveries
// @route   GET /api/deliveries/vendor
// @access  Vendor only

const getVendorDeliveries = async (req, res) => {
  try {
    const allowedQueryKeys = ['status', 'search', 'page', 'limit'];

    const invalidKeys = Object.keys(req.query).filter(
      key => !allowedQueryKeys.includes(key)
    );

    if (invalidKeys.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        invalidKeys
      });
    }

    const { status, search } = req.query;

    if (
      (status !== undefined && typeof status !== 'string') ||
      (search !== undefined && typeof search !== 'string')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameter format'
      });
    }

    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters'
      });
    }

    if (
      status &&
      !['scheduled', 'out_for_delivery', 'delivered'].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery status'
      });
    }

    if (search !== undefined && (
      search.trim().length < 1 || search.trim().length > 100
    )) {
      return res.status(400).json({
        success: false,
        message: 'Search must be between 1 and 100 characters'
      });
    }
    const filter = {
      vendor: req.user._id
    };

    if (status) {
      filter.status = status;
    }

    if (search !== undefined) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { 'items.productName': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.city': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.state': { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [deliveries, total] = await Promise.all([
      Delivery.find(filter)
        .populate('order', 'status deliveryDate')
        .populate('customer', 'name phone')
        .populate('items.product', 'name images')
        .sort({ scheduledDate: 1, createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Delivery.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      deliveries
    });

  } catch (error) {
    console.error('Get vendor deliveries error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch vendor deliveries'
    });
  }
};

// @desc    Get all deliveries
// @route   GET /api/deliveries/admin
// @access  Admin only

const getAllDeliveries = async (req, res) => {
  try {
    const allowedQueryKeys = ['status', 'search', 'page', 'limit'];

    const invalidKeys = Object.keys(req.query).filter(
      key => !allowedQueryKeys.includes(key)
    );

    if (invalidKeys.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameters',
        invalidKeys
      });
    }

    const { status, search } = req.query;

    if (
      (status !== undefined && typeof status !== 'string') ||
      (search !== undefined && typeof search !== 'string')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameter format'
      });
    }

    const page = req.query.page === undefined ? 1 : Number(req.query.page);
    const limit = req.query.limit === undefined ? 10 : Number(req.query.limit);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination parameters'
      });
    }

    if (
      status &&
      !['scheduled', 'out_for_delivery', 'delivered'].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery status'
      });
    }

    if (search !== undefined && (
      search.trim().length < 1 || search.trim().length > 100
    )) {
      return res.status(400).json({
        success: false,
        message: 'Search must be between 1 and 100 characters'
      });
    }
    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (search !== undefined) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { 'items.productName': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.city': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.state': { $regex: escapedSearch, $options: 'i' } }
      ];
    }

    const skip = (page - 1) * limit;

    const [deliveries, total] = await Promise.all([
      Delivery.find(filter)
        .populate('order', 'status deliveryDate')
        .populate('customer', 'name email phone')
        .populate('vendor', 'name email phone')
        .populate('items.product', 'name images')
        .sort({ scheduledDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit),

      Delivery.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
      deliveries
    });

  } catch (error) {
    console.error('Get all deliveries error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch deliveries'
    });
  }
};

// @desc    Update delivery status
// @route   PATCH /api/deliveries/:id/status
// @access  Vendor / Admin

const updateDeliveryStatus = async (req, res) => {
    if (!['vendor', 'admin'].includes(req.user.role)) {
    return res.status(403).json({
        success: false,
        message: 'Not authorized to update deliveries'
    });
    }
    let session;

  try {
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !Object.prototype.hasOwnProperty.call(req.body, 'status') ||
      typeof req.body.status !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only a valid status field is allowed'
      });
    }
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery ID'
      });
    }

    const validStatuses = [
      'out_for_delivery',
      'delivered'
    ];

    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid delivery status'
      });
    }

    session = await mongoose.startSession();

    let updatedDelivery = null;

    await session.withTransaction(async () => {
      const filter = {
        _id: id,
        ...(req.user.role === 'vendor'
          ? { vendor: req.user._id }
          : {})
      };

      const delivery = await Delivery.findOne(filter).session(session);

      if (!delivery) {
        const error = new Error('Delivery not found');
        error.statusCode = 404;
        throw error;
      }

      const allowedTransitions = {
        scheduled: ['out_for_delivery'],
        out_for_delivery: ['delivered'],
        delivered: []
      };

      if (!allowedTransitions[delivery.status].includes(status)) {
        const error = new Error(
          `Delivery cannot be changed from ${delivery.status} to ${status}`
        );
        error.statusCode = 400;
        throw error;
      }

      const order = await Order.findById(delivery.order).session(session);

      if (
        !order ||
        !['confirmed', 'out_for_delivery'].includes(order.status)
      ) {
        const error = new Error(
          'Delivery can only be updated for confirmed or dispatched orders'
        );
        error.statusCode = 400;
        throw error;
      }

      const timestamp = new Date();

      const updateFields = { status };

      if (status === 'out_for_delivery') {
        updateFields.dispatchedAt = timestamp;

        // First vendor dispatch moves the order to out_for_delivery
        if (order.status === 'confirmed') {
          const orderUpdate = await Order.updateOne(
            { _id: order._id, status: 'confirmed' },
            { $set: { status: 'out_for_delivery' } },
            { session }
          );

          if (orderUpdate.modifiedCount !== 1) {
            throw new Error('Unable to update order dispatch status');
          }
        }
      }

      if (status === 'delivered') {
        updateFields.deliveredAt = timestamp;
      }

      updatedDelivery = await Delivery.findOneAndUpdate(
        {
          _id: delivery._id,
          vendor: delivery.vendor,
          status: delivery.status
        },
        { $set: updateFields },
        {
          new: true,
          runValidators: true,
          session
        }
      );

      if (!updatedDelivery) {
        const error = new Error(
          'Delivery status changed. Please refresh and try again.'
        );
        error.statusCode = 409;
        throw error;
      }
      // Activate order only after every vendor delivery is delivered
      if (status === 'delivered') {
        const totalDeliveries = await Delivery.countDocuments({
          order: order._id
        }).session(session);

        if (totalDeliveries === 0) {
          throw new Error('No delivery records found for this order');
        }
        const pendingDeliveries = await Delivery.countDocuments({
          order: order._id,
          status: { $ne: 'delivered' }
        }).session(session);

        if (pendingDeliveries === 0) {
          const acceptedItems = order.items.filter(
          item => item.vendorStatus === 'accepted'
        );

        if (acceptedItems.length === 0) {
          throw new Error(
            'No accepted items available for rental activation'
          );
        }

        // Validate accepted item references before using them
        const invalidItem = acceptedItems.some(item =>
          !item.vendor ||
          !item.product ||
          !mongoose.Types.ObjectId.isValid(item.vendor) ||
          !mongoose.Types.ObjectId.isValid(item.product)
        );

        if (invalidItem) {
          throw new Error(
            'Rental item is missing valid vendor or product information'
          );
        }

        // Expected vendor IDs from accepted order items
        const expectedVendorIds = new Set(
          acceptedItems.map(item => item.vendor.toString())
        );

        // Actual vendor IDs from delivery records
        const deliveryRecords = await Delivery.find({
          order: order._id
        })
          .select('vendor')
          .session(session);

        const actualVendorIds = new Set(
          deliveryRecords.map(delivery => delivery.vendor.toString())
        );

        // Verify exact vendor matching, not just matching counts
        const vendorsMatch =
          deliveryRecords.length === expectedVendorIds.size &&
          actualVendorIds.size === expectedVendorIds.size &&
          [...expectedVendorIds].every(id => actualVendorIds.has(id));

        if (!vendorsMatch || totalDeliveries !== deliveryRecords.length) {
          throw new Error(
            'Delivery records are incomplete or vendor information does not match'
          );
        }

    // Atomically activate the order
    const activatedOrder = await Order.findOneAndUpdate(
      {
        _id: order._id,
        status: 'out_for_delivery'
      },
      {
        $set: { status: 'active' }
      },
      {
        new: true,
        session
      }
    );

    if (!activatedOrder) {
      const error = new Error(
        'Order could not be activated. Please verify its status.'
      );
      error.statusCode = 409;
      throw error;
    }

    const activationDate = new Date();

    const rentalRecords = acceptedItems.map(item => {
      if (!item.vendor || !item.product) {
        throw new Error(
          'Rental item is missing vendor or product information'
        );
      }

      return {
        order: activatedOrder._id,
        customer: activatedOrder.user,
        vendor: item.vendor,
        product: item.product,
        productName: item.productName,
        quantity: item.quantity,
        monthlyRent: item.monthlyRent,
        securityDeposit: item.securityDeposit,
        tenureMonths: item.tenureMonths,
        startDate: activationDate,
        endDate: calculateRentalEndDate(
          activationDate,
          item.tenureMonths
        ),
        status: 'active'
      };
    });

    await Rental.create(rentalRecords, { session, ordered: true });
  }
}
    });

    return res.status(200).json({
      success: true,
      message: 'Delivery status updated successfully',
      delivery: updatedDelivery
    });

  } catch (error) {
    console.error('Update delivery status error:', error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to update delivery status'
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  getMyDeliveries,
  getVendorDeliveries,
  getAllDeliveries,
  updateDeliveryStatus
};