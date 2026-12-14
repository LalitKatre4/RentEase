
const express = require('express');
const router = express.Router();

const {
  createVendor,
  getAllOrders,
  updateOrderStatus,
  createServiceArea,
  getAllServiceAreas,
  updateServiceArea,
  getAllUsers,
  updateUserStatus,
  getAdminDashboard
} = require('../controllers/adminController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

// Only authenticated Admin can create Vendor accounts
router.post(
  '/vendors',
  protect,
  authorizeRoles('admin'),
  createVendor
);

// Get all customer orders (Admin only)
router.get(
  '/orders',
  protect,
  authorizeRoles('admin'),
  getAllOrders
);

// Update rental order status (Admin only)
router.patch(
  '/orders/:id/status',
  protect,
  authorizeRoles('admin'),
  updateOrderStatus
);

// Create service area (Admin only)
router.post(
  '/service-areas',
  protect,
  authorizeRoles('admin'),
  createServiceArea
);

// Get all service areas (Admin only)
router.get(
  '/service-areas',
  protect,
  authorizeRoles('admin'),
  getAllServiceAreas
);

// Update service area availability (Admin only)
router.patch(
  '/service-areas/:id',
  protect,
  authorizeRoles('admin'),
  updateServiceArea
);

// Get all users (Admin only)
router.get(
  '/users',
  protect,
  authorizeRoles('admin'),
  getAllUsers
);

// Update customer/vendor account status (Admin only)
router.patch(
  '/users/:id/status',
  protect,
  authorizeRoles('admin'),
  updateUserStatus
);

// Get admin dashboard statistics
router.get(
  '/dashboard',
  protect,
  authorizeRoles('admin'),
  getAdminDashboard
);

module.exports = router;
