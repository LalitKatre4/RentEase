const express = require('express');
const router = express.Router();

const {
  createMaintenanceRequest,
  getMyMaintenanceRequests,
  getVendorMaintenanceRequests,
  getAllMaintenanceRequests,
  getMaintenanceById,
  updateMaintenanceStatus
} = require('../controllers/maintenanceController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

// Customer routes
router.post(
  '/rentals/:rentalId',
  protect,
  authorizeRoles('customer'),
  createMaintenanceRequest
);

router.get(
  '/my-requests',
  protect,
  authorizeRoles('customer'),
  getMyMaintenanceRequests
);

// Vendor routes
router.get(
  '/vendor',
  protect,
  authorizeRoles('vendor'),
  getVendorMaintenanceRequests
);

// Admin routes
router.get(
  '/admin',
  protect,
  authorizeRoles('admin'),
  getAllMaintenanceRequests
);

// Shared role-aware detail
router.get(
  '/:id',
  protect,
  authorizeRoles('customer', 'vendor', 'admin'),
  getMaintenanceById
);

// Vendor/Admin status management
router.patch(
  '/:id/status',
  protect,
  authorizeRoles('vendor', 'admin'),
  updateMaintenanceStatus
);

module.exports = router;