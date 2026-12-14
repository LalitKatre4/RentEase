
const express = require('express');
const router = express.Router();

const {
  checkServiceAvailability,
  getPublicServiceAreas
} = require('../controllers/serviceAreaController');

// Public routes
router.get('/check', checkServiceAvailability);
router.get('/', getPublicServiceAreas);

module.exports = router;
