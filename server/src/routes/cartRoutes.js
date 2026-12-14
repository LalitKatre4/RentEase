
const express = require('express');
const router = express.Router();

const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart
} = require('../controllers/cartController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

// Customer-only cart routes
router.use(protect, authorizeRoles('customer'));

// Get customer's cart
router.get('/', getCart);

// Add product to cart
router.post('/items', addToCart);

// Update cart item
router.patch('/items/:productId', updateCartItem);

// Remove cart item
router.delete('/items/:productId', removeCartItem);

// Clear entire cart
router.delete('/', clearCart);

module.exports = router;
