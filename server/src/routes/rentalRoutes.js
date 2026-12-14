
const express = require('express');
const router = express.Router();

const {
  getMyRentals,
  getVendorRentals,
  getAllRentals,
  getRentalById,
  completeRental,
  extendRental,
  raiseDepositDispute,
  resolveDepositDispute
} = require('../controllers/rentalController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

// Customer rental history
router.get(
  '/my-rentals',
  protect,
  authorizeRoles('customer'),
  getMyRentals
);

// Vendor rental management
router.get(
  '/vendor',
  protect,
  authorizeRoles('vendor'),
  getVendorRentals
);

// Admin platform rental listing
router.get(
  '/admin',
  protect,
  authorizeRoles('admin'),
  getAllRentals
);

router.patch(
  '/admin/:id/complete',
  protect,
  authorizeRoles('admin'),
  completeRental
);

// Admin resolves a deposit dispute
router.patch(
  '/admin/:id/dispute',
  protect,
  authorizeRoles('admin'),
  resolveDepositDispute
);

// Customer disputes a damage deduction
router.patch(
  '/:id/dispute',
  protect,
  authorizeRoles('customer'),
  raiseDepositDispute
);

// Customer rental tenure extension
router.patch(
  '/:id/extend',
  protect,
  authorizeRoles('customer'),
  extendRental
);

// Rental details: accessible to owner or admin
router.get(
  '/:id',
  protect,
  authorizeRoles('customer', 'vendor', 'admin'),
  getRentalById
);

module.exports = router;
