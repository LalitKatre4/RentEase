const mongoose = require('mongoose');

const Pickup = require('../models/Pickup');
const Rental = require('../models/Rental');
const User = require('../models/User');


// @desc    Request pickup for an active rental
// @route   POST /api/pickups/rentals/:rentalId
// @access  Customer only

const requestPickup = async (req, res) => {
  try {
    const { rentalId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(rentalId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    const rental = await Rental.findOne({
      _id: rentalId,
      customer: req.user._id,
      status: 'active'
    });

    if (!rental) {
      return res.status(404).json({
        success: false,
        message: 'Active rental not found'
      });
    }

    const existingPickup = await Pickup.findOne({
      rental: rental._id
    });

    if (existingPickup) {
      return res.status(409).json({
        success: false,
        message: 'Pickup request already exists for this rental'
      });
    }

    const pickup = await Pickup.create({
      rental: rental._id,
      order: rental.order,
      customer: rental.customer,
      vendor: rental.vendor,
      product: rental.product,
      productName: rental.productName,
      quantity: rental.quantity,
      status: 'requested'
    });

    return res.status(201).json({
      success: true,
      message: 'Pickup requested successfully',
      pickup
    });

  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'Pickup request already exists for this rental'
      });
    }

    console.error('Request pickup error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to request pickup'
    });
  }
};

// @desc    Get customer's pickup history
// @route   GET /api/pickups/my-pickups
// @access  Customer only

const getMyPickups = async (req, res) => {
  try {
    const allowedFilters = ['status', 'search', 'page', 'limit'];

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
      search,
      page = '1',
      limit = '10'
    } = req.query;

    if (
      status !== undefined &&
      (
        typeof status !== 'string' ||
        !['requested', 'scheduled', 'picked_up', 'received'].includes(status)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup status'
      });
    }

    if (
      typeof page !== 'string' ||
      typeof limit !== 'string' ||
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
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
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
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
        message: 'Search must contain 1 to 100 characters'
      });
    }

    const filter = {
      customer: req.user._id
    };

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.productName = {
        $regex: escapedSearch,
        $options: 'i'
      };
    }

    const [pickups, total] = await Promise.all([
      Pickup.find(filter)
        .populate('rental', 'startDate endDate status')
        .populate('order', 'status')
        .populate('vendor', 'name phone')
        .populate('product', 'name images')
        .sort({ requestedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize),

      Pickup.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      pickups
    });

  } catch (error) {
    console.error('Get customer pickups error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch your pickups'
    });
  }
};

// @desc    Get vendor's pickup requests
// @route   GET /api/pickups/vendor
// @access  Vendor only

const getVendorPickups = async (req, res) => {
  try {
    const allowedFilters = ['status', 'search', 'page', 'limit'];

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
      search,
      page = '1',
      limit = '10'
    } = req.query;

    const validStatuses = [
      'requested',
      'scheduled',
      'picked_up',
      'received'
    ];

    if (
      status !== undefined &&
      (
        typeof status !== 'string' ||
        !validStatuses.includes(status)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup status'
      });
    }

    if (
      typeof page !== 'string' ||
      typeof limit !== 'string' ||
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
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
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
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
        message: 'Search must contain 1 to 100 characters'
      });
    }

    const filter = {
      vendor: req.user._id
    };

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.trim().replace(
        /[.*+?^${}()|[\]\\]/g,
        '\\$&'
      );

      filter.productName = {
        $regex: escapedSearch,
        $options: 'i'
      };
    }

    const [pickups, total] = await Promise.all([
      Pickup.find(filter)
        .populate('rental', 'startDate endDate status')
        .populate('order', 'status')
        .populate('customer', 'name phone')
        .populate('product', 'name images')
        .sort({ requestedAt: 1, createdAt: 1 })
        .skip(skip)
        .limit(pageSize),

      Pickup.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      pickups
    });

  } catch (error) {
    console.error('Get vendor pickups error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch vendor pickups'
    });
  }
};

// @desc    Get all platform pickup requests
// @route   GET /api/pickups/admin
// @access  Admin only

const getAllPickups = async (req, res) => {
  try {
    const allowedFilters = ['status', 'search', 'page', 'limit'];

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
      search,
      page = '1',
      limit = '10'
    } = req.query;

    const validStatuses = [
      'requested',
      'scheduled',
      'picked_up',
      'received'
    ];

    if (
      status !== undefined &&
      (
        typeof status !== 'string' ||
        !validStatuses.includes(status)
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup status'
      });
    }

    if (
      typeof page !== 'string' ||
      typeof limit !== 'string' ||
      !/^[1-9]\d*$/.test(page) ||
      !/^[1-9]\d*$/.test(limit)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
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
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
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
        message: 'Search must contain 1 to 100 characters'
      });
    }

    const filter = {};

    if (status) {
      filter.status = status;
    }

    if (search) {
      const escapedSearch = search.trim().replace(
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

    const [pickups, total] = await Promise.all([
      Pickup.find(filter)
        .populate('rental', 'startDate endDate status')
        .populate('order', 'status paymentStatus')
        .populate('customer', 'name email phone')
        .populate('vendor', 'name email phone')
        .populate('product', 'name images')
        .populate('inspectedBy', 'name email')
        .sort({ requestedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(pageSize),

      Pickup.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: currentPage,
      limit: pageSize,
      totalPages: Math.ceil(total / pageSize),
      pickups
    });

  } catch (error) {
    console.error('Get all pickups error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch platform pickups'
    });
  }
};


// @desc    Update pickup status and inspect returned product
// @route   PATCH /api/pickups/:id/status
// @access  Vendor or Admin

const updatePickupStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup ID'
      });
    }

    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Request body must be a valid JSON object'
      });
    }

    const allowedFields = [
      'status',
      'scheduledDate',
      'condition',
      'damageDescription',
      'missingPartsDescription',
      'inspectionNotes',
      'damageAmount'
    ];

    const invalidFields = Object.keys(req.body).filter(
      field => !allowedFields.includes(field)
    );

    if (
      invalidFields.length > 0 ||
      typeof req.body.status !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup update fields'
      });
    }

    const {
      status,
      scheduledDate,
      condition,
      damageDescription,
      missingPartsDescription,
      inspectionNotes,
      damageAmount
    } = req.body;

    const transitions = {
      requested: 'scheduled',
      scheduled: 'picked_up',
      picked_up: 'received'
    };

    if (!Object.values(transitions).includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pickup status'
      });
    }

    const filter = { _id: id };

    if (req.user.role === 'vendor') {
      filter.vendor = req.user._id;
    }

    const pickup = await Pickup.findOne(filter);

    if (!pickup) {
      return res.status(404).json({
        success: false,
        message: 'Pickup not found'
      });
    }

    const expectedNextStatus = transitions[pickup.status];

    if (status !== expectedNextStatus) {
      return res.status(409).json({
        success: false,
        message: `Pickup cannot be changed from ${pickup.status} to ${status}`
      });
    }

    const updateFields = { status };

    // Validate scheduled date
    if (status === 'scheduled') {
      if (
        typeof scheduledDate !== 'string' ||
        !scheduledDate.trim()
      ) {
        return res.status(400).json({
          success: false,
          message: 'A valid scheduled date is required'
        });
      }

      const parsedDate = new Date(scheduledDate);

      if (
        Number.isNaN(parsedDate.getTime()) ||
        parsedDate <= new Date()
      ) {
        return res.status(400).json({
          success: false,
          message: 'Scheduled date must be a valid future date'
        });
      }

      updateFields.scheduledDate = parsedDate;

    } else if (scheduledDate !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Scheduled date can only be set when scheduling pickup'
      });
    }

    // Record pickup collection time
    if (status === 'picked_up') {
      updateFields.pickedUpAt = new Date();
    }

    // Validate returned product condition
    if (status === 'received') {
      if (
        !['good', 'damaged', 'missing_parts'].includes(condition)
      ) {
        return res.status(400).json({
          success: false,
          message: 'Please select a valid product condition'
        });
      }

      const validateDescription = (value) =>
        typeof value === 'string' &&
        value.trim().length > 0 &&
        value.trim().length <= 1000;

      if (
        condition === 'damaged' &&
        !validateDescription(damageDescription)
      ) {
        return res.status(400).json({
          success: false,
          message: 'A damage description of 1 to 1000 characters is required'
        });
      }

      if (
        condition === 'missing_parts' &&
        !validateDescription(missingPartsDescription)
      ) {
        return res.status(400).json({
          success: false,
          message: 'A missing parts description of 1 to 1000 characters is required'
        });
      }
            if (
        damageAmount === undefined ||
        typeof damageAmount !== 'number' ||
        !Number.isFinite(damageAmount) ||
        damageAmount < 0
      ) {
        return res.status(400).json({
          success: false,
          message: 'Damage amount must be a valid non-negative number'
        });
      }

      const rental = await Rental.findById(pickup.rental);

      if (!rental) {
        return res.status(404).json({
          success: false,
          message: 'Associated rental not found'
        });
      }

      const maximumDeduction =
        Number(rental.securityDeposit || 0) * pickup.quantity;

      if (damageAmount > maximumDeduction) {
        return res.status(400).json({
          success: false,
          message: 'Damage amount cannot exceed the security deposit'
        });
      }

      if (condition === 'good' && damageAmount > 0) {
        return res.status(400).json({
          success: false,
          message: 'Damage amount must be zero for a good condition product'
        });
      }

      for (const [field, value] of [
        ['damageDescription', damageDescription],
        ['missingPartsDescription', missingPartsDescription],
        ['inspectionNotes', inspectionNotes]
      ]) {
        if (
          value !== undefined &&
          (
            typeof value !== 'string' ||
            value.trim().length > 1000
          )
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} must not exceed 1000 characters`
          });
        }
      }

      updateFields.condition = condition;
      updateFields.damageAmount = damageAmount;

      updateFields.damageDescription =
        damageDescription?.trim() || '';

      updateFields.missingPartsDescription =
        missingPartsDescription?.trim() || '';

      updateFields.inspectionNotes =
        inspectionNotes?.trim() || '';

      updateFields.inspectedBy = req.user._id;
      updateFields.inspectedAt = new Date();
      updateFields.receivedAt = new Date();

    } else if (
      condition !== undefined ||
      damageDescription !== undefined ||
      missingPartsDescription !== undefined ||
      inspectionNotes !== undefined ||
      damageAmount !== undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Inspection details can only be submitted when receiving the product'
      });
    }

    const updatedPickup = await Pickup.findOneAndUpdate(
      {
        ...filter,
        status: pickup.status
      },
      {
        $set: updateFields
      },
      {
        returnDocument: 'after',
        runValidators: true
      }
    );

    if (!updatedPickup) {
      return res.status(409).json({
        success: false,
        message: 'Pickup status was changed by another request. Please refresh and try again.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Pickup status and inspection details updated successfully',
      pickup: updatedPickup
    });

  } catch (error) {
    console.error('Update pickup status error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to update pickup status'
    });
  }
};




module.exports = {
  requestPickup,
  getMyPickups,
  getVendorPickups,
  getAllPickups,
  updatePickupStatus
};