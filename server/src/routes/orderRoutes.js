
const express = require('express');
const router = express.Router();

const { checkout, getMyOrders,getOrderById,cancelOrder } = require('../controllers/orderController');
const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// Customer-only order routes
router.use(protect, authorizeRoles('customer'));

// Checkout and create rental order
router.get('/my-orders', getMyOrders);
router.post('/checkout', checkout);
router.get('/:id', getOrderById);
router.patch('/:id/cancel', cancelOrder);


module.exports = router;
