const express = require('express');
const router = express.Router();

const {
  getMyDeliveries,
  getVendorDeliveries,
  getAllDeliveries,
  updateDeliveryStatus
} = require('../controllers/deliveryController');

const { protect, authorizeRoles } = require('../middleware/authMiddleware');

// All routes require authentication
router.use(protect);

// Customer: View own deliveries
router.get(
  '/my-deliveries',
  authorizeRoles('customer'),
  getMyDeliveries
);

// Vendor: View own deliveries
router.get(
  '/vendor',
  authorizeRoles('vendor'),
  getVendorDeliveries
);

// Admin: View all deliveries
router.get(
  '/admin',
  authorizeRoles('admin'),
  getAllDeliveries
);

// Vendor/Admin: Update delivery status
router.patch(
  '/:id/status',
  authorizeRoles('vendor', 'admin'),
  updateDeliveryStatus
);

module.exports = router;