
const mongoose = require('mongoose');
const Maintenance = require('../models/Maintenance');
const Rental = require('../models/Rental');

const issueTypes = [
  'damage',
  'malfunction',
  'repair',
  'other'
];

const maintenanceStatuses = [
  'requested',
  'accepted',
  'rejected',
  'in_progress',
  'resolved'
];

const searchableStatuses = maintenanceStatuses;

const escapeRegex = value =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const validateBody = req => {
  if (
    !req.body ||
    typeof req.body !== 'object' ||
    Array.isArray(req.body)
  ) {
    return 'Request body must be a valid JSON object';
  }

  return null;
};

const validatePagination = query => {
  const allowedFields = [
    'status',
    'search',
    'page',
    'limit'
  ];

  const invalidFields = Object.keys(query).filter(
    key => !allowedFields.includes(key)
  );

  if (invalidFields.length > 0) {
    return {
      error: `Invalid query parameters: ${invalidFields.join(', ')}`
    };
  }

  let page = 1;
  let limit = 10;

  if (query.page !== undefined) {
    page = Number(query.page);

    if (
      !Number.isSafeInteger(page) ||
      page < 1
    ) {
      return { error: 'Page must be a positive integer' };
    }
  }

  if (query.limit !== undefined) {
    limit = Number(query.limit);

    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100
    ) {
      return { error: 'Limit must be between 1 and 100' };
    }
  }

  if (!Number.isSafeInteger((page - 1) * limit)) {
    return { error: 'Invalid pagination values' };
  }

  if (
    query.status !== undefined &&
    !searchableStatuses.includes(query.status)
  ) {
    return { error: 'Invalid maintenance status' };
  }

  let search = '';

  if (query.search !== undefined) {
    if (typeof query.search !== 'string') {
      return { error: 'Search must be a string' };
    }

    search = query.search.trim();

    if (search.length < 1 || search.length > 100) {
      return {
        error: 'Search must be between 1 and 100 characters'
      };
    }
  }

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    status: query.status,
    search
  };
};

const getMaintenancePopulate = role => {
  const isAdmin = role === 'admin';

  return [
    {
      path: 'rental',
      select: 'startDate endDate status'
    },
    {
      path: 'order',
      select: 'status'
    },
    {
      path: 'customer',
      select: isAdmin ? 'name email phone' : 'name'
    },
    {
      path: 'vendor',
      select: isAdmin ? 'name email phone' : 'name'
    },
    {
      path: 'product',
      select: 'name category subCategory images'
    }
  ];
};

// Create maintenance request - Customer
const createMaintenanceRequest = async (req, res) => {
  try {
    const bodyError = validateBody(req);

    if (bodyError) {
      return res.status(400).json({
        success: false,
        message: bodyError
      });
    }

    const allowedFields = [
      'issueType',
      'description'
    ];

    const invalidFields = Object.keys(req.body).filter(
      key => !allowedFields.includes(key)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${invalidFields.join(', ')}`
      });
    }

    const { rentalId } = req.params;
    const { issueType, description } = req.body;

    if (!mongoose.isValidObjectId(rentalId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental ID'
      });
    }

    if (
      typeof issueType !== 'string' ||
      !issueTypes.includes(issueType)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid issue type'
      });
    }

    if (typeof description !== 'string') {
      return res.status(400).json({
        success: false,
        message: 'Description must be a string'
      });
    }

    const cleanDescription = description.trim();

    if (
      cleanDescription.length < 10 ||
      cleanDescription.length > 1000
    ) {
      return res.status(400).json({
        success: false,
        message: 'Description must be between 10 and 1000 characters'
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

    const maintenance = await Maintenance.create({
      rental: rental._id,
      order: rental.order,
      customer: rental.customer,
      vendor: rental.vendor,
      product: rental.product,
      productName: rental.productName,
      issueType,
      description: cleanDescription
    });

    return res.status(201).json({
      success: true,
      message: 'Maintenance request created successfully',
      maintenance
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An unresolved maintenance request already exists for this rental'
      });
    }

    console.error('Create maintenance error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to create maintenance request'
    });
  }
};

// Shared listing helper
const getMaintenanceList = async (req, res, filter) => {
  const pagination = validatePagination(req.query);

  if (pagination.error) {
    return res.status(400).json({
      success: false,
      message: pagination.error
    });
  }

  const {
    page,
    limit,
    skip,
    status,
    search
  } = pagination;

  const query = { ...filter };

  if (status) {
    query.status = status;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');

    query.$or = [
      { productName: regex },
      { description: regex },
      { issueType: regex }
    ];
  }

  const [total, maintenanceRequests] = await Promise.all([
    Maintenance.countDocuments(query),

    Maintenance.find(query)
      .populate(getMaintenancePopulate(req.user.role))
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit)
      .lean()
  ]);

  return res.status(200).json({
    success: true,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit),
    maintenanceRequests
  });
};

// Customer maintenance history
const getMyMaintenanceRequests = async (req, res) => {
  try {
    return await getMaintenanceList(
      req,
      res,
      { customer: req.user._id }
    );
  } catch (error) {
    console.error('Customer maintenance list error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch maintenance requests'
    });
  }
};

// Vendor maintenance management
const getVendorMaintenanceRequests = async (req, res) => {
  try {
    return await getMaintenanceList(
      req,
      res,
      { vendor: req.user._id }
    );
  } catch (error) {
    console.error('Vendor maintenance list error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch maintenance requests'
    });
  }
};

// Admin maintenance management
const getAllMaintenanceRequests = async (req, res) => {
  try {
    return await getMaintenanceList(req, res, {});
  } catch (error) {
    console.error('Admin maintenance list error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch maintenance requests'
    });
  }
};

// Role-aware maintenance detail
const getMaintenanceById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid maintenance ID'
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

    const maintenance = await Maintenance.findOne(filter)
      .populate(getMaintenancePopulate(req.user.role))

    if (!maintenance) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance request not found'
      });
    }

    return res.status(200).json({
      success: true,
      maintenance
    });
  } catch (error) {
    console.error('Maintenance detail error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to fetch maintenance request'
    });
  }
};

// Vendor/Admin update maintenance status
const updateMaintenanceStatus = async (req, res) => {
  try {
    const bodyError = validateBody(req);

    if (bodyError) {
      return res.status(400).json({
        success: false,
        message: bodyError
      });
    }

    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid maintenance ID'
      });
    }

    const allowedFields = [
      'status',
      'vendorResponse',
      'resolutionNotes'
    ];

    const invalidFields = Object.keys(req.body).filter(
      key => !allowedFields.includes(key)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: `Invalid fields: ${invalidFields.join(', ')}`
      });
    }

    const {
      status,
      vendorResponse,
      resolutionNotes
    } = req.body;

    if (
      typeof status !== 'string' ||
      !['accepted', 'rejected', 'in_progress', 'resolved'].includes(status)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid maintenance status'
      });
    }

    if (
      vendorResponse !== undefined &&
      typeof vendorResponse !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vendor response must be a string'
      });
    }

    if (
      resolutionNotes !== undefined &&
      typeof resolutionNotes !== 'string'
    ) {
      return res.status(400).json({
        success: false,
        message: 'Resolution notes must be a string'
      });
    }

    const cleanResponse = vendorResponse?.trim() || '';
    const cleanNotes = resolutionNotes?.trim() || '';

    if (cleanResponse.length > 500) {
      return res.status(400).json({
        success: false,
        message: 'Vendor response cannot exceed 500 characters'
      });
    }

    if (cleanNotes.length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'Resolution notes cannot exceed 1000 characters'
      });
    }

    if (status === 'rejected' && !cleanResponse) {
      return res.status(400).json({
        success: false,
        message: 'A rejection reason is required'
      });
    }

    if (status === 'resolved' && !cleanNotes) {
      return res.status(400).json({
        success: false,
        message: 'Resolution notes are required'
      });
    }

    if (
      status !== 'accepted' &&
      status !== 'rejected' &&
      vendorResponse !== undefined
    ) {
      return res.status(400).json({
        success: false,
        message: 'Vendor response is only allowed when accepting or rejecting'
      });
    }

    if (status !== 'resolved' && resolutionNotes !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Resolution notes are only allowed when resolving a request'
      });
    }

    const filter = { _id: id };

    if (req.user.role === 'vendor') {
      filter.vendor = req.user._id;
    } else if (req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    const existing = await Maintenance.findOne(filter);

    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Maintenance request not found'
      });
    }

    const allowedTransitions = {
      requested: ['accepted', 'rejected'],
      accepted: ['in_progress'],
      in_progress: ['resolved'],
      rejected: [],
      resolved: []
    };

    if (!allowedTransitions[existing.status].includes(status)) {
      return res.status(409).json({
        success: false,
        message: `Cannot change status from ${existing.status} to ${status}`
      });
    }

    const update = { status };

    if (status === 'accepted' || status === 'rejected') {
      update.vendorResponse = cleanResponse;
      update.respondedAt = new Date();
    }

    if (status === 'resolved') {
      update.resolutionNotes = cleanNotes;
      update.resolvedAt = new Date();
    }

    const maintenance = await Maintenance.findOneAndUpdate(
      {
        ...filter,
        status: existing.status
      },
      { $set: update },
      {
        new: true,
        runValidators: true
      }
    ).populate(getMaintenancePopulate(req.user.role));

    if (!maintenance) {
      return res.status(409).json({
        success: false,
        message: 'Maintenance request was updated by another operation. Please refresh and try again.'
      });
    }

    return res.status(200).json({
      success: true,
      message: 'Maintenance status updated successfully',
      maintenance
    });
  } catch (error) {
    console.error('Update maintenance status error:', error);

    return res.status(500).json({
      success: false,
      message: 'Failed to update maintenance status'
    });
  }
};

module.exports = {
  createMaintenanceRequest,
  getMyMaintenanceRequests,
  getVendorMaintenanceRequests,
  getAllMaintenanceRequests,
  getMaintenanceById,
  updateMaintenanceStatus
};
