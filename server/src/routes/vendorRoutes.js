
const express = require('express');
const router = express.Router();

const {
  getVendorOrders,
  getVendorOrderById,
  updateVendorItemStatus
} = require('../controllers/vendorController');

const {
  protect,
  authorizeRoles
} = require('../middleware/authMiddleware');

// All routes require an active, authenticated vendor
router.use(protect, authorizeRoles('vendor'));

router.get('/orders', getVendorOrders);

router.get('/orders/:id', getVendorOrderById);

router.patch(
  '/orders/:id/items/:productId/status',
  updateVendorItemStatus
);

module.exports = router;
