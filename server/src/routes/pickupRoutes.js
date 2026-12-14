const express = require('express');
const router = express.Router();

const {
  requestPickup,
  getMyPickups,
  getVendorPickups,
  getAllPickups,
  updatePickupStatus
} = require('../controllers/pickupController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

router.use(protect);

// Customer routes
router.post(
  '/rentals/:rentalId',
  authorizeRoles('customer'),
  requestPickup
);

router.get(
  '/my-pickups',
  authorizeRoles('customer'),
  getMyPickups
);

// Vendor routes
router.get(
  '/vendor',
  authorizeRoles('vendor'),
  getVendorPickups
);

// Admin routes
router.get(
  '/admin',
  authorizeRoles('admin'),
  getAllPickups
);

// Vendor and Admin pickup status management
router.patch(
  '/:id/status',
  authorizeRoles('vendor', 'admin'),
  updatePickupStatus
);

module.exports = router;