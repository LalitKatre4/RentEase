
const User = require('../models/User');
const Order = require('../models/Order');
const mongoose = require('mongoose');
const Product = require('../models/Product');
const Rental = require('../models/Rental');
const Delivery = require('../models/Delivery');
const calculateRentalEndDate = require('../utils/rentalDates');
const ServiceArea = require('../models/ServiceArea');
const Pickup = require('../models/Pickup');
const Maintenance = require('../models/Maintenance');



// @desc    Create a new Vendor account
// @route   POST /api/admin/vendors
// @access  Admin only

const createVendor = async (req, res) => {
  try {
    const { name, email, password, phone } = req.body;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Name, email and password are required'
      });
    }

    if (name.trim().length < 2 || name.trim().length > 50) {
      return res.status(400).json({
        success: false,
        message: 'Name must be between 2 and 50 characters'
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'Password must contain at least 8 characters'
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if email is already registered
    const existingUser = await User.findOne({
      email: normalizedEmail
    });

    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists'
      });
    }

    // Create Vendor account
    const vendor = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      phone: phone ? phone.trim() : '',
      role: 'vendor'
    });

    return res.status(201).json({
      success: true,
      message: 'Vendor account created successfully',
      vendor: {
        id: vendor._id,
        name: vendor.name,
        email: vendor.email,
        phone: vendor.phone,
        role: vendor.role,
        isActive: vendor.isActive
      }
    });

  } catch (error) {
    console.error('Vendor creation error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Failed to create Vendor account'
    });
  }
};
// @desc    Get all rental orders
// @route   GET /api/admin/orders
// @access  Admin only

const getAllOrders = async (req, res) => {
  try {
    const allowedFilters = ['status', 'paymentStatus', 'search', 'page', 'limit'];

    const invalidFilters = Object.keys(req.query).filter(
      key => !allowedFilters.includes(key)
    );

    if (invalidFilters.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Invalid query parameter'
      });
    }

    const {
      status,
      paymentStatus,
      search,
      page = '1',
      limit = '10'
    } = req.query;

    const validStatuses = [
      'pending',
      'confirmed',
      'out_for_delivery',
      'active',
      'completed',
      'cancelled'
    ];

    const validPaymentStatuses = [
      'pending',
      'paid',
      'failed',
      'refunded'
    ];

    if (status && !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status'
      });
    }

    if (paymentStatus && !validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid payment status'
      });
    }

    if (
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit) ||
      Number(limit) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
    }

    if (
      search !== undefined &&
      (typeof search !== 'string' || search.trim().length < 1 || search.trim().length > 100)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Search must contain 1 to 100 characters'
      });
    }

    const filter = {};

    if (status) filter.status = status;
    if (paymentStatus) filter.paymentStatus = paymentStatus;

    if (search) {
      const escapedSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      const matchingUsers = await User.find({
        role: 'customer',
        $or: [
          { name: { $regex: escapedSearch, $options: 'i' } },
          { email: { $regex: escapedSearch, $options: 'i' } }
        ]
      }).select('_id');

      const matchingUserIds = matchingUsers.map(user => user._id);

      const searchConditions = [
        { _id: mongoose.Types.ObjectId.isValid(search) ? search : null },
        { 'items.productName': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.fullName': { $regex: escapedSearch, $options: 'i' } },
        { 'deliveryAddress.phone': { $regex: escapedSearch, $options: 'i' } }
      ];

      if (matchingUserIds.length > 0) {
        searchConditions.push({ user: { $in: matchingUserIds } });
      }

      filter.$or = searchConditions;
    }

    const currentPage = Number(page);
    const pageSize = Number(limit);
    const skip = (currentPage - 1) * pageSize;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name email phone')
        .populate('items.product', 'name images category subCategory')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize),
      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      orders
    });
  } catch (error) {
    console.error('Get all orders error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch orders'
    });
  }
};

// @desc    Update rental order status
// @route   PATCH /api/admin/orders/:id/status
// @access  Admin only



const updateOrderStatus = async (req, res) => {
  let session;

  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate order ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    // Validate requested status
    const validStatuses = [
      'confirmed',
      'out_for_delivery',
      'completed',
      'cancelled'
    ];

    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status'
      });
    }

    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['out_for_delivery', 'cancelled'],
      out_for_delivery: [],
      active: ['completed'],
      completed: [],
      cancelled: []
    };

    session = await mongoose.startSession();

    let responseOrder = null;

    // Execute all database changes in one transaction
    await session.withTransaction(async () => {

      // Fetch latest order inside transaction
      const order = await Order.findById(id).session(session);

      if (!order) {
        const error = new Error('Order not found');
        error.statusCode = 404;
        throw error;
      }

      const previousStatus = order.status;

      // Validate status transition
      if (
        !allowedTransitions[previousStatus] ||
        !allowedTransitions[previousStatus].includes(status)
      ) {
        const error = new Error(
          `Order cannot be changed from ${previousStatus} to ${status}`
        );
        error.statusCode = 400;
        throw error;
      }
      // Prevent order completion while any rental is still active
if (status === 'completed') {
  const totalRentals = await Rental.countDocuments({
    order: order._id
  }).session(session);

  const activeRentals = await Rental.countDocuments({
    order: order._id,
    status: 'active'
  }).session(session);

  if (totalRentals === 0 || activeRentals > 0) {
    const error = new Error(
      'All rentals must be completed before completing the order'
    );
    error.statusCode = 400;
    throw error;
  }
}
      // Confirm only when every non-rejected vendor item is accepted
if (status === 'confirmed') {
  const pendingVendorItems = order.items.filter(
    item =>
      item.vendorStatus !== 'rejected' &&
      item.vendorStatus !== 'accepted'
  );

  if (pendingVendorItems.length > 0) {
    const error = new Error(
      'All active vendor items must be accepted before confirming the order'
    );
    error.statusCode = 400;
    throw error;
  }

  const activeVendorItems = order.items.filter(
    item => item.vendorStatus !== 'rejected'
  );

  if (activeVendorItems.length === 0) {
    const error = new Error(
      'An order with all items rejected cannot be confirmed'
    );
    error.statusCode = 400;
    throw error;
  }
}

// Create one delivery per vendor when order is confirmed
      if (status === 'confirmed') {
        const acceptedItems = order.items.filter(
          item => item.vendorStatus === 'accepted'
        );

        const vendorDeliveries = new Map();

        for (const item of acceptedItems) {
          if (!item.vendor || !item.product) {
            const error = new Error(
              'Accepted order item is missing vendor or product information'
            );
            error.statusCode = 400;
            throw error;
          }

          const vendorId = item.vendor.toString();

          if (!vendorDeliveries.has(vendorId)) {
            vendorDeliveries.set(vendorId, []);
          }

          vendorDeliveries.get(vendorId).push({
            product: item.product,
            productName: item.productName,
            quantity: item.quantity
          });
        }

        const deliveryRecords = [];

        for (const [vendorId, items] of vendorDeliveries) {
          deliveryRecords.push({
            order: order._id,
            customer: order.user,
            vendor: vendorId,
            items,
            deliveryAddress: order.deliveryAddress.toObject
              ? order.deliveryAddress.toObject()
              : order.deliveryAddress,
            scheduledDate: order.deliveryDate,
            status: 'scheduled'
          });
        }

        await Delivery.create(deliveryRecords, { session, ordered: true });
      }

      // Cancellation is allowed only for unpaid orders
      if (
        status === 'cancelled' &&
        order.paymentStatus !== 'pending'
      ) {
        const error = new Error(
          'Only unpaid orders can be cancelled'
        );
        error.statusCode = 400;
        throw error;
      }

      // Atomically claim the requested status transition
      const updatedOrder = await Order.findOneAndUpdate(
        {
          _id: id,
          status: previousStatus,
          ...(status === 'cancelled'
            ? { paymentStatus: 'pending' }
            : {})
        },
        {
          $set: { status }
        },
        {
          returnDocument: 'before',
          session
        }
      );

      if (!updatedOrder) {
        const error = new Error(
          'Order status has changed. Please refresh and try again.'
        );
        error.statusCode = 409;
        throw error;
      }
      // Create rentals when delivery is completed and order becomes active
    if (status === 'active') {

      const acceptedItems = updatedOrder.items.filter(
        item => item.vendorStatus === 'accepted'
      );

      if (acceptedItems.length === 0) {
        const error = new Error(
          'No accepted vendor items are available for rental activation'
        );
        error.statusCode = 400;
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
          order: updatedOrder._id,
          customer: updatedOrder.user,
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

  // Create every rental within the same order transaction
  await Rental.create(rentalRecords, { session });
}
    // Remove scheduled deliveries when cancelling an order
    if (status === 'cancelled') {
      await Delivery.deleteMany(
        { order: updatedOrder._id },
        { session }
      );
    }
      // Restore inventory when cancelling an order
      if (status === 'cancelled') {

        for (const item of updatedOrder.items) {
          if (item.vendorStatus === 'rejected') {
            continue;
          }
          const inventoryResult = await Product.updateOne(
            {
              _id: item.product,
              rentedQuantity: { $gte: item.quantity }
            },
            {
              $inc: {
                availableQuantity: item.quantity,
                rentedQuantity: -item.quantity
              }
            },
            { session }
          );

          // Any inventory failure aborts the complete transaction
          if (inventoryResult.matchedCount !== 1) {
            throw new Error(
              `Inventory restoration failed for product ${item.product}`
            );
          }
        }
      }

      responseOrder = {
        id: updatedOrder._id,
        status,
        paymentStatus: updatedOrder.paymentStatus
      };
    });

    // Success response only after transaction commits
    return res.status(200).json({
      success: true,
      message: 'Order status updated successfully',
      order: responseOrder
    });

  } catch (error) {
    console.error(
      'Update order status error:',
      error.message
    );

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to update order status'
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


// @desc    Create a new service area
// @route   POST /api/admin/service-areas
// @access  Admin only

const createServiceArea = async (req, res) => {
  try {
    const allowedFields = ['city', 'state', 'pincode'];

    const invalidFields = Object.keys(req.body).filter(
      key => !allowedFields.includes(key)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${invalidFields.join(', ')}`
      });
    }

    const { city, state, pincode } = req.body;

    if (
      typeof city !== 'string' ||
      typeof state !== 'string' ||
      typeof pincode !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'City, state and pincode must be strings'
      });
    }

    const normalizedCity = city.trim();
    const normalizedState = state.trim();
    const normalizedPincode = pincode.trim();

    if (
      normalizedCity.length < 2 ||
      normalizedCity.length > 100 ||
      normalizedState.length < 2 ||
      normalizedState.length > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'City and state must be between 2 and 100 characters'
      });
    }

    if (!/^[1-9][0-9]{5}$/.test(normalizedPincode)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid 6-digit Indian pincode'
      });
    }

    const serviceArea = await ServiceArea.create({
      city: normalizedCity,
      state: normalizedState,
      pincode: normalizedPincode
    });

    return res.status(201).json({
      success: true,
      message: 'Service area created successfully',
      serviceArea
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'This service area already exists'
      });
    }

    console.error('Create service area error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to create service area'
    });
  }
};


// @desc    Get all service areas
// @route   GET /api/admin/service-areas
// @access  Admin only

const getAllServiceAreas = async (req, res) => {
  try {
    const allowedFilters = [
      'city',
      'state',
      'isActive',
      'deliveryAvailable',
      'page',
      'limit'
    ];

    const invalidFilters = Object.keys(req.query).filter(
      key => !allowedFilters.includes(key)
    );

    if (invalidFilters.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid query parameters: ${invalidFilters.join(', ')}`
      });
    }

    const {
      city,
      state,
      isActive,
      deliveryAvailable,
      page = '1',
      limit = '10'
    } = req.query;

    if (
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit) ||
      Number(limit) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
    }

    for (const value of [isActive, deliveryAvailable]) {
      if (
        value !== undefined &&
        value !== 'true' &&
        value !== 'false'
      ) {
        return res.status(400).json({
          success: false,
          message: 'Boolean filters must be true or false'
        });
      }
    }

    const filter = {};

    if (city) {
      filter.city = {
        $regex: city.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i'
      };
    }

    if (state) {
      filter.state = {
        $regex: state.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'),
        $options: 'i'
      };
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (deliveryAvailable !== undefined) {
      filter.deliveryAvailable = deliveryAvailable === 'true';
    }

    const currentPage = Number(page);
    const pageSize = Number(limit);
    const skip = (currentPage - 1) * pageSize;

    const [serviceAreas, total] = await Promise.all([
      ServiceArea.find(filter)
        .sort({ city: 1, state: 1, pincode: 1 })
        .skip(skip)
        .limit(pageSize),

      ServiceArea.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      serviceAreas
    });

  } catch (error) {
    console.error('Get service areas error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch service areas'
    });
  }
};

// @desc    Update service area availability
// @route   PATCH /api/admin/service-areas/:id
// @access  Admin only

const updateServiceArea = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid service area ID'
      });
    }

    const allowedFields = ['isActive', 'deliveryAvailable'];

    const invalidFields = Object.keys(req.body).filter(
      key => !allowedFields.includes(key)
    );

    if (
      invalidFields.length > 0 ||
      Object.keys(req.body).length === 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only isActive and deliveryAvailable fields are allowed'
      });
    }

    for (const field of Object.keys(req.body)) {
      if (typeof req.body[field] !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: `${field} must be a boolean`
        });
      }
    }

    const serviceArea = await ServiceArea.findByIdAndUpdate(
      id,
      { $set: req.body },
      {
        new: true,
        runValidators: true
      }
    );

    if (!serviceArea) {
      return res.status(404).json({
        success: false,
        message: 'Service area not found'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Service area updated successfully',
      serviceArea
    });

  } catch (error) {
    console.error('Update service area error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update service area'
    });
  }
};


// @desc    Get all users
// @route   GET /api/admin/users
// @access  Admin only

const getAllUsers = async (req, res) => {
  try {
    const allowedFilters = [
      'role',
      'isActive',
      'search',
      'page',
      'limit'
    ];

    const invalidFilters = Object.keys(req.query).filter(
      key => !allowedFilters.includes(key)
    );

    if (invalidFilters.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid query parameters: ${invalidFilters.join(', ')}`
      });
    }

    const {
      role,
      isActive,
      search,
      page = '1',
      limit = '10'
    } = req.query;

    if (
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit) ||
      Number(limit) > 100
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
    }

    if (
      role !== undefined &&
      !['customer', 'vendor', 'admin'].includes(role)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user role'
      });
    }

    if (
      isActive !== undefined &&
      !['true', 'false'].includes(isActive)
    ) {
      return res.status(400).json({
        success: false,
        message: 'isActive must be true or false'
      });
    }

    if (
      search !== undefined &&
      (
        typeof search !== 'string' ||
        search.trim().length < 1 ||
        search.trim().length > 100
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Search must be between 1 and 100 characters'
      });
    }

    const filter = {};

    if (role) {
      filter.role = role;
    }

    if (isActive !== undefined) {
      filter.isActive = isActive === 'true';
    }

    if (search) {
      const safeSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { email: { $regex: safeSearch, $options: 'i' } },
        { phone: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    const currentPage = Number(page);
    const pageSize = Number(limit);
    const skip = (currentPage - 1) * pageSize;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('name email phone role isActive createdAt updatedAt')
        .sort({ createdAt: -1, _id: -1 })
        .skip(skip)
        .limit(pageSize)
        .lean(),

      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      users
    });

  } catch (error) {
    console.error('Get all users error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch users'
    });
  }
};

// @desc    Activate or deactivate a customer/vendor
// @route   PATCH /api/admin/users/:id/status
// @access  Admin only

const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid user ID'
      });
    }

    const allowedFields = ['isActive'];

    const invalidFields = Object.keys(req.body).filter(
      key => !allowedFields.includes(key)
    );

    if (
      invalidFields.length > 0 ||
      Object.keys(req.body).length !== 1 ||
      typeof req.body.isActive !== 'boolean'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Only a boolean isActive field is allowed'
      });
    }

    const user = await User.findById(id).select(
      'name email phone role isActive'
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found'
      });
    }

    if (user.role === 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin accounts cannot be modified through this endpoint'
      });
    }

    user.isActive = req.body.isActive;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'activated' : 'deactivated'} successfully`,
      user
    });

  } catch (error) {
    console.error('Update user status error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update user status'
    });
  }
};

// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Admin only


// @desc    Get admin dashboard statistics
// @route   GET /api/admin/dashboard
// @access  Admin only

const getAdminDashboard = async (req, res) => {
  try {
    const [
      totalCustomers,
      totalVendors,
      totalProducts,
      activeProducts,
      totalOrders,
      ordersByStatus,
      totalRentals,
      rentalsByStatus,
      totalDeliveries,
      deliveriesByStatus,
      totalPickups,
      pickupsByStatus,
      customerRetentionStats,
      totalMaintenanceRequests,
      pendingMaintenanceRequests,
      maintenanceResolutionStats,
      totalServiceAreas,
      activeServiceAreas,
      availableServiceAreas,
      rentalRevenue,
      totalRentalRevenue,
      inventoryStats,
    ] = await Promise.all([
      User.countDocuments({ role: 'customer' }),
      User.countDocuments({ role: 'vendor' }),

      Product.countDocuments(),
      Product.countDocuments({ isActive: true }),

      Order.countDocuments(),
      Order.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),

      Rental.countDocuments(),
      Rental.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),

      Delivery.countDocuments(),
      Delivery.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),

      Pickup.countDocuments(),
      Pickup.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
        { $sort: { _id: 1 } }
      ]),

      // Customer retention: customers with multiple rentals
      Rental.aggregate([
        {
          $group: {
            _id: '$customer',
            rentalCount: { $sum: 1 }
          }
        },
        {
          $group: {
            _id: null,
            totalCustomersWithRentals: { $sum: 1 },
            repeatCustomers: {
              $sum: {
                $cond: [
                  { $gte: ['$rentalCount', 2] },
                  1,
                  0
                ]
              }
            }
          }
        }
      ]),


      Maintenance.countDocuments(),
      Maintenance.countDocuments({
        status: { $in: ['requested', 'accepted', 'in_progress'] }
      }),

      // Average maintenance resolution time
      Maintenance.aggregate([
        {
          $match: {
            status: 'resolved',
            resolvedAt: { $ne: null }
          }
        },
        {
          $group: {
            _id: null,
            averageResolutionTimeMs: {
              $avg: {
                $subtract: ['$resolvedAt', '$createdAt']
              }
            },
            resolvedRequests: { $sum: 1 }
          }
        }
      ]),

      ServiceArea.countDocuments(),
      ServiceArea.countDocuments({ isActive: true }),
      ServiceArea.countDocuments({
        isActive: true,
        deliveryAvailable: true
      }),

      // Monthly recurring revenue from active rentals
      Rental.aggregate([
        { $match: { status: 'active' } },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $multiply: ['$monthlyRent', '$quantity']
              }
            }
          }
        }
      ]),
      // Total contract revenue from completed rentals
      Rental.aggregate([
        { $match: { status: 'completed' } },
        {
          $group: {
            _id: null,
            total: {
              $sum: {
                $multiply: [
                  '$monthlyRent',
                  '$quantity',
                  '$tenureMonths'
                ]
              }
            }
          }
        }
      ]),

      // Inventory utilisation and stock summary
      Product.aggregate([
        {
          $group: {
            _id: null,
            totalQuantity: { $sum: '$quantity' },
            rentedQuantity: { $sum: '$rentedQuantity' },
            damagedQuantity: { $sum: '$damagedQuantity' },
            availableQuantity: { $sum: '$availableQuantity' }
          }
        }
      ])
    ]);

    const retentionStats = customerRetentionStats[0] || {
      totalCustomersWithRentals: 0,
      repeatCustomers: 0
    };

    const customerRetentionRate =
      retentionStats.totalCustomersWithRentals > 0
        ? Number(
            (
              (retentionStats.repeatCustomers /
                retentionStats.totalCustomersWithRentals) * 100
            ).toFixed(2)
          )
        : 0;

    const mrr = rentalRevenue[0]?.total || 0;

    const maintenanceStats = maintenanceResolutionStats[0] || {
      averageResolutionTimeMs: 0,
      resolvedRequests: 0
    };

    const averageResolutionTimeHours = Number(
      (maintenanceStats.averageResolutionTimeMs / (1000 * 60 * 60)).toFixed(2)
    );

    const inventory = inventoryStats[0] || {
      totalQuantity: 0,
      rentedQuantity: 0,
      damagedQuantity: 0,
      availableQuantity: 0
    };
    const totalRevenue = totalRentalRevenue[0]?.total || 0;
    const inventoryUtilisation = inventory.totalQuantity > 0
      ? Number(
          ((inventory.rentedQuantity / inventory.totalQuantity) * 100).toFixed(2)
        )
      : 0;

    return res.status(200).json({
      success: true,
      dashboard: {
        users: {
          totalCustomers,
          totalVendors
        },

      customerRetention: {
        totalCustomersWithRentals: retentionStats.totalCustomersWithRentals,
        repeatCustomers: retentionStats.repeatCustomers,
        retentionRate: customerRetentionRate
      },

        products: {
          total: totalProducts,
          active: activeProducts,
          totalQuantity: inventory.totalQuantity,
          rentedQuantity: inventory.rentedQuantity,
          damagedQuantity: inventory.damagedQuantity,
          availableQuantity: inventory.availableQuantity,
          utilisation: inventoryUtilisation
        },
        revenue: {
          mrr,
          totalRevenue
        },
        orders: {
          total: totalOrders,
          byStatus: ordersByStatus
        },
        rentals: {
          total: totalRentals,
          byStatus: rentalsByStatus
        },
        deliveries: {
          total: totalDeliveries,
          byStatus: deliveriesByStatus
        },
        pickups: {
          total: totalPickups,
          byStatus: pickupsByStatus
        },
        
        maintenance: {
          total: totalMaintenanceRequests,
          pending: pendingMaintenanceRequests,
          resolvedRequests: maintenanceStats.resolvedRequests,
          averageResolutionTimeHours
        },

        serviceAreas: {
          total: totalServiceAreas,
          active: activeServiceAreas,
          deliveryAvailable: availableServiceAreas
        }
      }
    });

  } catch (error) {
    console.error('Admin dashboard error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch dashboard statistics'
    });
  }
};

module.exports = {
  createVendor,
  getAllOrders,
  updateOrderStatus,
  createServiceArea,
  getAllServiceAreas,
  updateServiceArea,
  getAllUsers,
  updateUserStatus,
  getAdminDashboard
};