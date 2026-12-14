
const ServiceArea = require('../models/ServiceArea');

// Check delivery availability using a PIN code
const checkServiceAvailability = async (req, res) => {
  try {
    const { pincode } = req.query;

    if (!pincode || !/^[1-9][0-9]{5}$/.test(pincode)) {
      return res.status(400).json({
        success: false,
        message: 'Please enter a valid 6-digit Indian pincode'
      });
    }

    const serviceArea = await ServiceArea.findOne({
      pincode,
      isActive: true,
      deliveryAvailable: true
    })
      .select('city state pincode')
      .lean();

    if (!serviceArea) {
      return res.status(200).json({
        success: true,
        available: false,
        message: 'Delivery is currently not available at this pincode'
      });
    }

    return res.status(200).json({
      success: true,
      available: true,
      message: 'Great! Delivery is available at your location',
      serviceArea
    });
  } catch (error) {
    console.error('Service availability check error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to check delivery availability'
    });
  }
};

// Get all active delivery service areas
const getPublicServiceAreas = async (req, res) => {
  try {
    const serviceAreas = await ServiceArea.find({
      isActive: true,
      deliveryAvailable: true
    })
      .select('city state pincode')
      .sort({ city: 1, pincode: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: serviceAreas.length,
      serviceAreas
    });
  } catch (error) {
    console.error('Public service areas error:', error);

    return res.status(500).json({
      success: false,
      message: 'Unable to fetch available delivery locations'
    });
  }
};

module.exports = {
  checkServiceAvailability,
  getPublicServiceAreas
};
