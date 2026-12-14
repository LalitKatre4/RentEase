
const Product = require('../models/Product');
const mongoose = require('mongoose');

// Add a new product (Vendor only)
const createProduct = async (req, res) => {
  try {
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product data'
      });
    }

    const {
      name,
      description,
      category,
      subCategory,
      monthlyRent,
      securityDeposit,
      tenureOptions,
      images = [],
      quantity
    } = req.body;

    // Validate required text fields
    if (
      typeof name !== 'string' ||
      !name.trim() ||
      typeof description !== 'string' ||
      !description.trim() ||
      typeof category !== 'string' ||
      !category.trim() ||
      typeof subCategory !== 'string' ||
      !subCategory.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid product details'
      });
    }

    // Normalize and validate category
    const normalizedCategory = category.trim().toLowerCase();

    if (!['furniture', 'appliances'].includes(normalizedCategory)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product category'
      });
    }

    // Validate rental price and security deposit
    if (
      typeof monthlyRent !== 'number' ||
      !Number.isFinite(monthlyRent) ||
      monthlyRent < 0 ||
      typeof securityDeposit !== 'number' ||
      !Number.isFinite(securityDeposit) ||
      securityDeposit < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Rental price and security deposit must be valid non-negative numbers'
      });
    }

    // Validate total stock quantity
    if (
      typeof quantity !== 'number' ||
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a non-negative whole number'
      });
    }

    // Validate rental tenure options
    if (
      !Array.isArray(tenureOptions) ||
      tenureOptions.length === 0 ||
      !tenureOptions.every(
        (tenure) =>
          Number.isInteger(tenure) && tenure > 0
      ) ||
      new Set(tenureOptions).size !== tenureOptions.length
    ) {
      return res.status(400).json({
        success: false,
        message: 'Tenure options must contain unique positive whole numbers'
      });
    }

    // Validate product images
    if (
      !Array.isArray(images) ||
      !images.every(
        (image) =>
          typeof image === 'string' && image.trim().length > 0
      )
    ) {
      return res.status(400).json({
        success: false,
        message: 'Images must be an array of valid image references'
      });
    }

    const product = await Product.create({
      name: name.trim(),
      description: description.trim(),
      category: normalizedCategory,
      subCategory: subCategory.trim(),
      monthlyRent,
      securityDeposit,
      tenureOptions,
      images: images.map((image) => image.trim()),
      quantity,
      rentedQuantity: 0,
      damagedQuantity: 0,
      underRepairQuantity: 0,
      availableQuantity: quantity,
      vendor: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: 'Product added successfully',
      product
    });

  } catch (error) {
    console.error('Create product error:', error.message);

    return res.status(400).json({
      success: false,
      message: 'Unable to add product. Please check the details.'
    });
  }
};


// Get inventory products for Vendor/Admin
const getManageProducts = async (req, res) => {
  try {
    const filter = {};

    // Vendors can only view their own products.
    // Admin can view all products.
    if (req.user.role === 'vendor') {
      filter.vendor = req.user._id;
    }

    const products = await Product.find(filter)
      .populate('vendor', 'name')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      total: products.length,
      products
    });

  } catch (error) {
    console.error('Get manage products error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch inventory products'
    });
  }
};



 // Get all active products (Public)
const getProducts = async (req, res) => {
  try {
    const {
      category,
      subCategory,
      search,
      minRent,
      maxRent,
      page = 1,
      limit = 12
    } = req.query;

    // Reject malformed query parameters
// Validate allowed query parameters
const allowedQueryParams = [
  'category',
  'subCategory',
  'search',
  'minRent',
  'maxRent',
  'page',
  'limit'
];

// Reject unsupported query parameters
const receivedParams = Object.keys(req.query);

const invalidParams = receivedParams.filter(
  (param) => !allowedQueryParams.includes(param)
);

if (invalidParams.length > 0) {
  return res.status(400).json({
    success: false,
    message: `Invalid query parameter: ${invalidParams[0]}`
  });
}

// Reject malformed query parameter values
for (const param of allowedQueryParams) {
  if (
    req.query[param] !== undefined &&
    typeof req.query[param] !== 'string'
  ) {
    return res.status(400).json({
      success: false,
      message: `Invalid query parameter: ${param}`
    });
  }
}
    const filter = {
      isActive: true,
      availableQuantity: { $gt: 0 }
    };

    // Validate category
    if (category !== undefined) {
      const normalizedCategory = category.trim().toLowerCase();

      if (!['furniture', 'appliances'].includes(normalizedCategory)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product category'
        });
      }

      filter.category = normalizedCategory;
    }

    // Escape special regex characters
    const escapeRegex = (value) =>
      value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

    // Validate and filter subcategory
    if (subCategory !== undefined) {
      const normalizedSubCategory = subCategory.trim();

      if (!normalizedSubCategory) {
        return res.status(400).json({
          success: false,
          message: 'Subcategory cannot be empty'
        });
      }

      filter.subCategory = new RegExp(
        `^${escapeRegex(normalizedSubCategory)}$`,
        'i'
      );
    }

    // Safe product search
    if (search !== undefined) {
      const normalizedSearch = search.trim();

      if (!normalizedSearch) {
        return res.status(400).json({
          success: false,
          message: 'Search term cannot be empty'
        });
      }

      if (normalizedSearch.length > 100) {
        return res.status(400).json({
          success: false,
          message: 'Search term cannot exceed 100 characters'
        });
      }

      const safeSearch = escapeRegex(normalizedSearch);

      filter.$or = [
        { name: { $regex: safeSearch, $options: 'i' } },
        { description: { $regex: safeSearch, $options: 'i' } }
      ];
    }

    // Validate rental price filters
    const parseRent = (value) => {
      if (value === undefined) return undefined;

      if (
        value.trim() === '' ||
        !/^\d+(\.\d{1,2})?$/.test(value)
      ) {
        return null;
      }

      const number = Number(value);

      return Number.isFinite(number) ? number : null;
    };

    const minimumRent = parseRent(minRent);
    const maximumRent = parseRent(maxRent);

    if (
      (minRent !== undefined && minimumRent === null) ||
      (maxRent !== undefined && maximumRent === null)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid rental price filter'
      });
    }

    if (
      minimumRent !== undefined &&
      maximumRent !== undefined &&
      minimumRent > maximumRent
    ) {
      return res.status(400).json({
        success: false,
        message: 'Minimum rent cannot exceed maximum rent'
      });
    }

    if (minimumRent !== undefined || maximumRent !== undefined) {
      filter.monthlyRent = {};

      if (minimumRent !== undefined) {
        filter.monthlyRent.$gte = minimumRent;
      }

      if (maximumRent !== undefined) {
        filter.monthlyRent.$lte = maximumRent;
      }
    }

    // Validate pagination
    const pageNumber = Number(page);
    const pageSize = Number(limit);

    if (
      !Number.isInteger(pageNumber) ||
      pageNumber < 1 ||
      !Number.isInteger(pageSize) ||
      pageSize < 1 ||
      pageSize > 50
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid pagination values'
      });
    }

    const [products, total] = await Promise.all([
      Product.find(filter)
        .populate('vendor', 'name')
        .sort({ createdAt: -1 })
        .skip((pageNumber - 1) * pageSize)
        .limit(pageSize),

      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      total,
      page: pageNumber,
      totalPages: Math.ceil(total / pageSize),
      products
    });

  } catch (error) {
    console.error('Get products error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch products'
    });
  }
};


// Get one product by ID (Public)
const getProductById = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findOne({
      _id: req.params.id,
      isActive: true
    }).populate('vendor', 'name');

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    return res.status(200).json({
      success: true,
      product
    });
  } catch (error) {
    console.error('Get product by ID error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch product'
    });
  }
};



// update product (Vendor only)
const updateProduct = async (req, res) => {
  try {
    if (
      !req.body ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product update data'
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    // Only product owner or Admin can update
    if (
      req.user.role !== 'admin' &&
      product.vendor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only update your own products'
      });
    }

    const allowedFields = [
      'name',
      'description',
      'category',
      'subCategory',
      'monthlyRent',
      'securityDeposit',
      'tenureOptions',
      'images',
      'quantity',
      'isActive'
    ];

    const receivedFields = Object.keys(req.body);

    if (receivedFields.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please provide at least one field to update'
      });
    }

    // Reject protected or unsupported fields
    const invalidFields = receivedFields.filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'One or more fields cannot be updated'
      });
    }

    // Validate text fields
    for (const field of ['name', 'description', 'subCategory']) {
      if (req.body[field] !== undefined) {
        if (
          typeof req.body[field] !== 'string' ||
          !req.body[field].trim()
        ) {
          return res.status(400).json({
            success: false,
            message: `Invalid ${field}`
          });
        }

        product[field] = req.body[field].trim();
      }
    }

    // Validate and normalize category
    if (req.body.category !== undefined) {
      if (typeof req.body.category !== 'string') {
        return res.status(400).json({
          success: false,
          message: 'Invalid product category'
        });
      }

      const category = req.body.category.trim().toLowerCase();

      if (!['furniture', 'appliances'].includes(category)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid product category'
        });
      }

      product.category = category;
    }

    // Validate rental price and security deposit
    for (const field of ['monthlyRent', 'securityDeposit']) {
      if (req.body[field] !== undefined) {
        const value = req.body[field];

        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < 0
        ) {
          return res.status(400).json({
            success: false,
            message: `${field} must be a valid non-negative number`
          });
        }

        product[field] = value;
      }
    }

    // Validate rental tenure options
    if (req.body.tenureOptions !== undefined) {
      const tenureOptions = req.body.tenureOptions;

      if (
        !Array.isArray(tenureOptions) ||
        tenureOptions.length === 0 ||
        !tenureOptions.every(
          (tenure) =>
            Number.isInteger(tenure) && tenure > 0
        ) ||
        new Set(tenureOptions).size !== tenureOptions.length
      ) {
        return res.status(400).json({
          success: false,
          message: 'Tenure options must contain unique positive whole numbers'
        });
      }

      product.tenureOptions = tenureOptions;
    }

    // Validate images
    if (req.body.images !== undefined) {
      const images = req.body.images;

      if (
        !Array.isArray(images) ||
        !images.every(
          (image) =>
            typeof image === 'string' && image.trim().length > 0
        )
      ) {
        return res.status(400).json({
          success: false,
          message: 'Images must be an array of valid image references'
        });
      }

      product.images = images.map((image) => image.trim());
    }

    // Validate active status
    if (req.body.isActive !== undefined) {
      if (typeof req.body.isActive !== 'boolean') {
        return res.status(400).json({
          success: false,
          message: 'isActive must be a boolean value'
        });
      }

      product.isActive = req.body.isActive;
    }

    // Preserve existing rented and damaged stock
const currentRentedQuantity = product.rentedQuantity || 0;
const currentDamagedQuantity = product.damagedQuantity || 0;
const currentUnderRepairQuantity = product.underRepairQuantity || 0;

const totalUnavailable =
  currentRentedQuantity +
  currentDamagedQuantity +
  currentUnderRepairQuantity;

// Validate existing stock data
if (
  !Number.isInteger(currentRentedQuantity) ||
  currentRentedQuantity < 0 ||
  !Number.isInteger(currentDamagedQuantity) ||
  currentDamagedQuantity < 0 ||
  totalUnavailable > product.quantity
) {
  return res.status(409).json({
    success: false,
    message: 'Product stock data is inconsistent'
  });
}

// Validate total stock quantity
if (req.body.quantity !== undefined) {
  const newQuantity = req.body.quantity;

  if (
    typeof newQuantity !== 'number' ||
    !Number.isInteger(newQuantity) ||
    newQuantity < 0
  ) {
    return res.status(400).json({
      success: false,
      message: 'Total quantity must be a non-negative whole number'
    });
  }

  if (
    newQuantity < totalUnavailable
  ) {
    return res.status(400).json({
      success: false,
      message:'Quantity cannot be lower than rented, damaged and under-repair stock'
    });
  }

  product.quantity = newQuantity;
}

// Preserve stock and calculate available quantity
product.rentedQuantity = currentRentedQuantity;
product.damagedQuantity = currentDamagedQuantity;

product.availableQuantity =
  product.quantity -
  currentRentedQuantity -
  currentDamagedQuantity -
  (product.underRepairQuantity || 0);

    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product
    });

  } catch (error) {
    console.error('Update product error:', error.message);

    return res.status(400).json({
      success: false,
      message: 'Unable to update product'
    });
  }
};



// Delete (deactivate) own product (Vendor/Admin)
const deleteProduct = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (
      req.user.role !== 'admin' &&
      product.vendor.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You can only delete your own products'
      });
    }

    if (!product.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Product is already inactive'
      });
    }

    product.isActive = false;
    await product.save();

    return res.status(200).json({
      success: true,
      message: 'Product deactivated successfully'
    });
  } catch (error) {
    console.error('Delete product error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to delete product'
    });
  }
};

module.exports = {
  createProduct,
  getProducts,
  getManageProducts,
  getProductById,
  updateProduct,
  deleteProduct
};

