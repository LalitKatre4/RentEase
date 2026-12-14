
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const ServiceArea = require('../models/ServiceArea');

const escapeRegex = value =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Checkout and create rental order
const checkout = async (req, res) => {
  let session;

  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body'
      });
    }

    const allowedFields = ['deliveryAddress', 'deliveryDate'];

    if (
      Object.keys(req.body).length !== 2 ||
      Object.keys(req.body).some(field => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide deliveryAddress and deliveryDate only'
      });
    }

    const { deliveryAddress, deliveryDate } = req.body;

    if (
      !deliveryAddress ||
      typeof deliveryAddress !== 'object' ||
      Array.isArray(deliveryAddress)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid delivery address is required'
      });
    }

    const addressFields = [
      'fullName',
      'phone',
      'addressLine',
      'city',
      'state',
      'postalCode'
    ];

    if (
      Object.keys(deliveryAddress).length !== addressFields.length ||
      addressFields.some(field =>
        typeof deliveryAddress[field] !== 'string' ||
        !deliveryAddress[field].trim()
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'All delivery address fields are required'
      });
    }

    const address = {};

    for (const field of addressFields) {
      address[field] = deliveryAddress[field].trim();
    }

    if (!/^\d{10,15}$/.test(address.phone.replace(/[\s+-]/g, ''))) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid phone number'
      });
    }

    if (!/^[1-9][0-9]{5}$/.test(address.postalCode)) {
      return res.status(400).json({
        success: false,
        message: 'Enter a valid 6-digit Indian pincode'
      });
    }

    const parsedDeliveryDate = new Date(deliveryDate);

    if (
      typeof deliveryDate !== 'string' ||
      Number.isNaN(parsedDeliveryDate.getTime()) ||
      parsedDeliveryDate <= new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Delivery date must be a valid future date'
      });
    }

    // Start MongoDB transaction
    session = await mongoose.startSession();

    let createdOrder = null;


    await session.withTransaction(async () => {

      const serviceArea = await ServiceArea.findOne({
      pincode: address.postalCode,
      city: {
        $regex: `^${escapeRegex(address.city)}$`,
        $options: 'i'
      },
      state: {
        $regex: `^${escapeRegex(address.state)}$`,
        $options: 'i'
      },
      isActive: true,
      deliveryAvailable: true
    }).session(session).lean();

    if (!serviceArea) {
      const error = new Error(
        'Delivery is not available for this city, state and pincode'
      );
      error.statusCode = 400;
      throw error;
    }
      // Fetch latest cart inside transaction
      const cart = await Cart.findOne({
        user: req.user._id
      }).session(session);

      if (!cart || cart.items.length === 0) {
        const error = new Error('Your cart is empty');
        error.statusCode = 400;
        throw error;
      }

      const orderItems = [];
      let totalMonthlyRent = 0;
      let totalSecurityDeposit = 0;
      let totalRentalAmount = 0;

      // Validate products and calculate prices from database
      for (const item of cart.items) {
        const product = await Product.findOne({
          _id: item.product,
          isActive: true
        }).session(session);

        if (!product) {
          const error = new Error(
            'One or more cart products are no longer available'
          );
          error.statusCode = 400;
          throw error;
        }

        if (item.quantity > product.availableQuantity) {
          const error = new Error(
            `Insufficient stock for ${product.name}`
          );
          error.statusCode = 400;
          throw error;
        }

        if (!product.tenureOptions.includes(item.tenureMonths)) {
          const error = new Error(
            `Selected tenure is no longer available for ${product.name}`
          );
          error.statusCode = 400;
          throw error;
        }

        const monthlyRent = product.monthlyRent;
        const securityDeposit = product.securityDeposit;

        const itemMonthlyRent = monthlyRent * item.quantity;
        const itemDeposit = securityDeposit * item.quantity;
        const itemRentalAmount =
          itemMonthlyRent * item.tenureMonths;

        totalMonthlyRent += itemMonthlyRent;
        totalSecurityDeposit += itemDeposit;
        totalRentalAmount += itemRentalAmount;

        orderItems.push({
          product: product._id,
          vendor: product.vendor,
          vendorStatus: 'pending',
          productName: product.name,
          quantity: item.quantity,
          monthlyRent,
          securityDeposit,
          tenureMonths: item.tenureMonths
        });
      }

      // Atomically reserve stock inside transaction

      for (const item of orderItems) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.product,
            isActive: true,
            availableQuantity: { $gte: item.quantity }
          },
          {
            $inc: {
              availableQuantity: -item.quantity,
              rentedQuantity: item.quantity
            }
          },
          {
            new: true,
            session
          }
        );

        if (!updatedProduct) {
          const error = new Error(
            `Stock changed during checkout for ${item.productName}`
          );
          error.statusCode = 409;
          throw error;
        }

      }

      const grandTotal =
        totalRentalAmount + totalSecurityDeposit;

      // Create order inside same transaction
      const orders = await Order.create(
        [{
          user: req.user._id,
          items: orderItems,
          deliveryAddress: address,
          deliveryDate: parsedDeliveryDate,
          totalMonthlyRent,
          totalSecurityDeposit,
          totalRentalAmount,
          grandTotal,
          status: 'pending',
          paymentStatus: 'pending'
        }],
        { session }
      );

      createdOrder = orders[0];

      // Clear cart inside same transaction
      cart.items = [];
      await cart.save({ session });
    });

    return res.status(201).json({
      success: true,
      message: 'Rental order created successfully',
      order: createdOrder
    });

  } catch (error) {
    console.error('Checkout error:', error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to complete checkout'
    });

  } finally {
  if (session) {
    try {
      await session.endSession();
    } catch (sessionError) {
      console.error('Checkout session cleanup error:', sessionError.message);
    }
  }
}
};


// Get all orders belonging to the logged-in customer
const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({
      user: req.user._id
    })
      .populate('items.product', 'name images category subCategory')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: orders.length,
      orders
    });
  } catch (error) {
    console.error('Get my orders error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your orders'
    });
  }
};

// Get details of a specific order
const getOrderById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    const order = await Order.findOne({
      _id: req.params.id,
      user: req.user._id
    }).populate(
      'items.product',
      'name images category subCategory'
    );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    return res.status(200).json({
      success: true,
      order
    });
  } catch (error) {
    console.error('Get order details error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch order details'
    });
  }
};



// Cancel a customer's rental order using MongoDB transaction
const cancelOrder = async (req, res) => {
  let session;

  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    session = await mongoose.startSession();

    let cancelledOrderId = null;

    await session.withTransaction(async () => {
      // Atomically find and cancel only eligible unpaid orders
      const cancelledOrder = await Order.findOneAndUpdate(
        {
          _id: req.params.id,
          user: req.user._id,
          status: { $in: ['pending', 'confirmed'] },
          paymentStatus: 'pending'
        },
        {
          $set: { status: 'cancelled' }
        },
        {
          new: true,
          session
        }
      );

      if (!cancelledOrder) {
        const error = new Error('Order cannot be cancelled');
        error.statusCode = 400;
        throw error;
      }

      // Restore inventory only for non-rejected items
for (const item of cancelledOrder.items) {
  if (item.vendorStatus === 'rejected') {
    continue;
  }

  const result = await Product.updateOne(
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

  if (result.matchedCount !== 1) {
    const error = new Error(
      `Unable to restore inventory for ${item.productName}`
    );
    error.statusCode = 409;
    throw error;
  }
}

      cancelledOrderId = cancelledOrder._id;
    });

    return res.status(200).json({
      success: true,
      message: 'Order cancelled successfully',
      orderId: cancelledOrderId,
      status: 'cancelled'
    });

  } catch (error) {
    console.error('Cancel order error:', error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to cancel order'
    });

  } finally {
  if (session) {
    try {
      await session.endSession();
    } catch (sessionError) {
      console.error('Cancel order session cleanup error:', sessionError.message);
    }
  }
}
};


module.exports = { checkout, getMyOrders, getOrderById, cancelOrder};
