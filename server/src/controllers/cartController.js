
const mongoose = require('mongoose');
const Cart = require('../models/Cart');
const Product = require('../models/Product');

// Get logged-in customer's cart
const getCart = async (req, res) => {
  try {
    let cart = await Cart.findOne({ user: req.user._id })
      .populate({
        path: 'items.product',
        select: 'name description category subCategory monthlyRent securityDeposit images availableQuantity tenureOptions isActive'
      });

    if (!cart) {
      cart = await Cart.create({
        user: req.user._id,
        items: []
      });
    }

    return res.status(200).json({
      success: true,
      cart
    });
  } catch (error) {
    console.error('Get cart error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to fetch cart'
    });
  }
};

// Add product to cart
const addToCart = async (req, res) => {
  try {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body'
      });
    }

    const allowedFields = ['productId', 'quantity', 'tenureMonths'];
    const unsupportedFields = Object.keys(req.body).filter(
      field => !allowedFields.includes(field)
    );

    if (unsupportedFields.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Unsupported fields in request'
      });
    }

    const { productId, quantity, tenureMonths } = req.body;

    if (
      typeof productId !== 'string' ||
      !mongoose.Types.ObjectId.isValid(productId)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Valid product ID is required'
      });
    }

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a positive whole number'
      });
    }

    if (!Number.isInteger(tenureMonths) || tenureMonths < 1) {
      return res.status(400).json({
        success: false,
        message: 'Tenure must be a positive whole number'
      });
    }

    const product = await Product.findOne({
      _id: productId,
      isActive: true
    });

    if (!product) {
      return res.status(404).json({
        success: false,
        message: 'Product not found'
      });
    }

    if (product.availableQuantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Product is currently out of stock'
      });
    }

    if (!product.tenureOptions.includes(tenureMonths)) {
      return res.status(400).json({
        success: false,
        message: 'Selected rental tenure is not available'
      });
    }

    if (quantity > product.availableQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity exceeds available stock'
      });
    }

    let cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      cart = new Cart({
        user: req.user._id,
        items: []
      });
    }

    const existingItem = cart.items.find(
      item => item.product.toString() === productId
    );

    if (existingItem) {
      if (existingItem.tenureMonths !== tenureMonths) {
        return res.status(400).json({
          success: false,
          message: 'Product is already in cart with a different tenure. Update or remove it first.'
        });
      }

      const updatedQuantity = existingItem.quantity + quantity;

      if (updatedQuantity > product.availableQuantity) {
        return res.status(400).json({
          success: false,
          message: 'Total cart quantity exceeds available stock'
        });
      }

      existingItem.quantity = updatedQuantity;
    } else {
      cart.items.push({
        product: product._id,
        quantity,
        tenureMonths
      });
    }

    await cart.save();

    await cart.populate({
      path: 'items.product',
      select: 'name description category subCategory monthlyRent securityDeposit images availableQuantity tenureOptions isActive'
    });

    return res.status(200).json({
      success: true,
      message: 'Product added to cart successfully',
      cart
    });
  } catch (error) {
    console.error('Add to cart error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to add product to cart'
    });
  }
};


// Update cart item quantity and/or rental tenure
const updateCartItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid request body'
      });
    }

    const allowedFields = ['quantity', 'tenureMonths'];
    const fields = Object.keys(req.body);

    if (
      fields.length === 0 ||
      fields.some(field => !allowedFields.includes(field))
    ) {
      return res.status(400).json({
        success: false,
        message: 'Provide valid quantity or tenureMonths'
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const item = cart.items.find(
      entry => entry.product.toString() === req.params.productId
    );

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in cart'
      });
    }

    const product = await Product.findOne({
      _id: req.params.productId,
      isActive: true
    });

    if (!product) {
      return res.status(400).json({
        success: false,
        message: 'Product is no longer available'
      });
    }

    const quantity = req.body.quantity !== undefined
      ? req.body.quantity
      : item.quantity;

    const tenureMonths = req.body.tenureMonths !== undefined
      ? req.body.tenureMonths
      : item.tenureMonths;

    if (!Number.isInteger(quantity) || quantity < 1) {
      return res.status(400).json({
        success: false,
        message: 'Quantity must be a positive whole number'
      });
    }

    if (quantity > product.availableQuantity) {
      return res.status(400).json({
        success: false,
        message: 'Requested quantity exceeds available stock'
      });
    }

    if (
      !Number.isInteger(tenureMonths) ||
      !product.tenureOptions.includes(tenureMonths)
    ) {
      return res.status(400).json({
        success: false,
        message: 'Selected rental tenure is not available'
      });
    }

    item.quantity = quantity;
    item.tenureMonths = tenureMonths;

    await cart.save();

    await cart.populate({
      path: 'items.product',
      select: 'name description category subCategory monthlyRent securityDeposit images availableQuantity tenureOptions isActive'
    });

    return res.status(200).json({
      success: true,
      message: 'Cart item updated successfully',
      cart
    });
  } catch (error) {
    console.error('Update cart item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to update cart item'
    });
  }
};

// Remove one product from cart
const removeCartItem = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.productId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid product ID'
      });
    }

    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    const itemIndex = cart.items.findIndex(
      item => item.product.toString() === req.params.productId
    );

    if (itemIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'Product not found in cart'
      });
    }

    cart.items.splice(itemIndex, 1);
    await cart.save();

    return res.status(200).json({
      success: true,
      message: 'Product removed from cart successfully',
      cart
    });
  } catch (error) {
    console.error('Remove cart item error:', error.message);
    return res.status(500).json({
      success: false,
      message: 'Unable to remove product from cart'
    });
  }
};


// Clear entire customer's cart
const clearCart = async (req, res) => {
  try {
    const cart = await Cart.findOne({ user: req.user._id });

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: 'Cart not found'
      });
    }

    if (cart.items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Cart is already empty'
      });
    }

    cart.items = [];
    await cart.save();

    return res.status(200).json({
      success: true,
      message: 'Cart cleared successfully',
      cart
    });
  } catch (error) {
    console.error('Clear cart error:', error.message);

    return res.status(500).json({
      success: false,
      message: 'Unable to clear cart'
    });
  }
};


module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
};
