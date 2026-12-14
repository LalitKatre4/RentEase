
const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

// Allowed order-level statuses
const validOrderStatuses = [
  'pending',
  'confirmed',
  'out_for_delivery',
  'active',
  'completed',
  'cancelled'
];



// @desc    Get orders containing the logged-in vendor's products
// @route   GET /api/vendor/orders
// @access  Vendor only

const getVendorOrders = async (req, res) => {
  try {
    const allowedFilters = [
      'status',
      'vendorStatus',
      'page',
      'limit'
    ];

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
      vendorStatus,
      page = '1',
      limit = '10'
    } = req.query;

    if (status && !validOrderStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order status'
      });
    }

    const validVendorStatuses = [
      'pending',
      'accepted',
      'rejected'
    ];

    if (
      vendorStatus &&
      !validVendorStatuses.includes(vendorStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid vendor status'
      });
    }

    if (
  !/^[1-9]\d*$/.test(page) ||
  !/^[1-9]\d*$/.test(limit) ||
  Number(limit) > 100 ||
  !Number.isSafeInteger(Number(page)) ||
  !Number.isSafeInteger(Number(limit)) ||
  !Number.isSafeInteger((Number(page) - 1) * Number(limit))
) {
  return res.status(400).json({
    success: false,
    message: 'Invalid pagination values'
  });
}
    const itemFilter = {
      vendor: req.user._id
    };

    if (vendorStatus) {
      itemFilter.vendorStatus = vendorStatus;
    }

    const filter = {
      items: {
        $elemMatch: itemFilter
      }
    };

    // By default, cancelled orders are excluded from the active queue.
    // Vendors can explicitly request cancelled order history.
    if (status) {
      filter.status = status;
    } else {
      filter.status = { $ne: 'cancelled' };
    }

    const currentPage = Number(page);
    const pageSize = Number(limit);
    const skip = (currentPage - 1) * pageSize;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate('user', 'name phone')
        .populate(
          'items.product',
          'name images category subCategory'
        )
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageSize),

      Order.countDocuments(filter)
    ]);

    const vendorOrders = orders.map(order => {
      const orderObject = order.toObject();

      orderObject.items = orderObject.items.filter(
        item =>
          item.vendor &&
          item.vendor.toString() === req.user._id.toString() &&
          (!vendorStatus || item.vendorStatus === vendorStatus)
      );

      delete orderObject.totalMonthlyRent;
      delete orderObject.totalSecurityDeposit;
      delete orderObject.totalRentalAmount;
      delete orderObject.grandTotal;

      return orderObject;
    });

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      orders: vendorOrders
    });

  } catch (error) {
    console.error('Get vendor orders error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch vendor orders'
    });
  }
};


// @desc    Get one order containing the vendor's own items
// @route   GET /api/vendor/orders/:id
// @access  Vendor only

const getVendorOrderById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order ID'
      });
    }

    const order = await Order.findOne({
      _id: id,
      'items.vendor': req.user._id
    })
      .populate('user', 'name phone')
      .populate(
        'items.product',
        'name images category subCategory'
      );

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    const orderObject = order.toObject();

    orderObject.items = orderObject.items.filter(
      item =>
        item.vendor &&
        item.vendor.toString() === req.user._id.toString()
    );

    delete orderObject.totalMonthlyRent;
    delete orderObject.totalSecurityDeposit;
    delete orderObject.totalRentalAmount;
    delete orderObject.grandTotal;

    return res.status(200).json({
      success: true,
      order: orderObject
    });

  } catch (error) {
    console.error('Get vendor order details error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch vendor order details'
    });
  }
};


// @desc    Accept or reject a vendor's own order item
// @route   PATCH /api/vendor/orders/:id/items/:productId/status
// @access  Vendor only

const updateVendorItemStatus = async (req, res) => {
  let session;

  try {
    const { id, productId } = req.params;

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid order or product ID'
      });
    }

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length !== 1 ||
      !Object.prototype.hasOwnProperty.call(req.body, 'status')
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide status only'
      });
    }

    const { status } = req.body;

    if (!['accepted', 'rejected'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be accepted or rejected'
      });
    }

    session = await mongoose.startSession();

    let responseData = null;

    await session.withTransaction(async () => {

      // Find only an order containing this vendor's product
      const order = await Order.findOne({
        _id: id,
        items: {
            $elemMatch: {
            product: productId,
            vendor: req.user._id
            }
        }
        }).session(session);

      if (!order) {
        const error = new Error('Order or vendor item not found');
        error.statusCode = 404;
        throw error;
      }

      // Vendor decisions are allowed only while order is pending
      if (
        order.status !== 'pending' ||
        order.paymentStatus !== 'pending'
      ) {
        const error = new Error(
          'Vendor decisions are not allowed for this order'
        );
        error.statusCode = 400;
        throw error;
      }

      const matchingItems = order.items.filter(
        item =>
          item.product.toString() === productId &&
          item.vendor &&
          item.vendor.toString() === req.user._id.toString()
      );

      if (matchingItems.length !== 1) {
        const error = new Error(
          'Vendor item could not be identified uniquely'
        );
        error.statusCode = 409;
        throw error;
      }

      const item = matchingItems[0];

      if (item.vendorStatus !== 'pending') {
        const error = new Error(
          `This item has already been ${item.vendorStatus}`
        );
        error.statusCode = 409;
        throw error;
      }

            // Restore inventory only when vendor rejects the item
      if (status === 'rejected') {
        const product = await Product.findById(item.product)
          .select('quantity availableQuantity rentedQuantity')
          .session(session);

        if (!product || product.rentedQuantity < item.quantity) {
          const error = new Error(
            'Unable to restore rejected product inventory'
          );
          error.statusCode = 409;
          throw error;
        }

        if (product.availableQuantity + item.quantity > product.quantity) {
          const error = new Error(
            'Inventory restoration would exceed total product quantity'
          );
          error.statusCode = 409;
          throw error;
        }

        const inventoryResult = await Product.updateOne(
          {
            _id: item.product,
            rentedQuantity: { $gte: item.quantity },
            availableQuantity: {
              $lte: product.quantity - item.quantity
            }
          },
          {
            $inc: {
              availableQuantity: item.quantity,
              rentedQuantity: -item.quantity
            }
          },
          { session }
        );

        if (inventoryResult.matchedCount !== 1) {
          const error = new Error(
            'Unable to restore rejected product inventory'
          );
          error.statusCode = 409;
          throw error;
        }
      }

      // Update only this vendor's item status
      item.vendorStatus = status;

      // Recalculate order totals using non-rejected items only
      const activeItems = order.items.filter(
        orderItem => orderItem.vendorStatus !== 'rejected'
      );

      order.totalMonthlyRent = 0;
      order.totalSecurityDeposit = 0;
      order.totalRentalAmount = 0;

      for (const activeItem of activeItems) {
        const itemMonthlyRent =
          activeItem.monthlyRent * activeItem.quantity;

        const itemDeposit =
          activeItem.securityDeposit * activeItem.quantity;

        const itemRentalAmount =
          itemMonthlyRent * activeItem.tenureMonths;

        order.totalMonthlyRent += itemMonthlyRent;
        order.totalSecurityDeposit += itemDeposit;
        order.totalRentalAmount += itemRentalAmount;
      }

      order.grandTotal =
        order.totalRentalAmount + order.totalSecurityDeposit;

      // Automatically cancel if every item has been rejected
      if (activeItems.length === 0) {
        order.status = 'cancelled';
      }

      await order.save({ session });

      responseData = {
        orderId: order._id,
        productId,
        vendorStatus: item.vendorStatus,
        orderStatus: order.status,
        remainingItems: activeItems.length
      };
    });

    return res.status(200).json({
      success: true,
      message: `Order item ${status} successfully`,
      result: responseData
    });

  } catch (error) {
    console.error('Update vendor item status error:', error.message);

    return res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : 'Unable to update vendor item status'
    });

  } finally {
    if (session) {
      await session.endSession();
    }
  }
};


module.exports = {
  getVendorOrders,
  getVendorOrderById,
  updateVendorItemStatus
};
