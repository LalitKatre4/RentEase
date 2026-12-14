
const express = require('express');
const router = express.Router();

const {
  createProduct,
  getProducts,
  getManageProducts,
  getProductById,
  updateProduct,
  deleteProduct
} = require('../controllers/productController');

const { protect, authorizeRoles } = require('../middleware/authMiddleware');

const {
  createRepair,
  getRepairs,
  updateRepairStatus
} = require('../controllers/repairController');

// Public routes
router.get('/', getProducts);

// Protected inventory management route
router.get(
  '/manage',
  protect,
  authorizeRoles('vendor', 'admin'),
  getManageProducts
);

// Repair management routes
router.post(
  '/:id/repairs',
  protect,
  authorizeRoles('vendor', 'admin'),
  createRepair
);

router.get(
  '/repairs',
  protect,
  authorizeRoles('vendor', 'admin'),
  getRepairs
);

router.patch(
  '/repairs/:id/status',
  protect,
  authorizeRoles('vendor', 'admin'),
  updateRepairStatus
);
router.get('/:id', getProductById);
// Vendor-only routes
router.post('/', protect, authorizeRoles('vendor', 'admin'), createProduct);
router.put('/:id', protect, authorizeRoles('vendor', 'admin'), updateProduct);
router.delete('/:id', protect, authorizeRoles('vendor', 'admin'), deleteProduct);

module.exports = router;
