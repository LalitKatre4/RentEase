
const express = require('express');
const cors = require('cors');
require('dotenv').config();
const productRoutes = require('./routes/productRoutes');
const cartRoutes = require('./routes/cartRoutes');

const connectDB = require('./config/db');

const app = express();

const authRoutes = require('./routes/authRoutes');
const adminRoutes = require('./routes/adminRoutes');
const orderRoutes = require('./routes/orderRoutes');
const vendorRoutes = require('./routes/vendorRoutes');
const rentalRoutes = require('./routes/rentalRoutes');
const deliveryRoutes = require('./routes/deliveryRoutes');
const pickupRoutes = require('./routes/pickupRoutes');
const maintenanceRoutes = require('./routes/maintenanceRoutes');
const serviceAreaRoutes = require('./routes/serviceAreaRoutes');



app.use(cors({
  origin: [
    'http://localhost:5173',
    'https://rent-ease-liart-seven.vercel.app'
  ]
}));

app.use(express.json({ limit: '10kb' }));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/vendor', vendorRoutes);
app.use('/api/rentals', rentalRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/pickups', pickupRoutes);
app.use('/api/maintenance', maintenanceRoutes);
app.use('/api/service-areas', serviceAreaRoutes);

// Health check API
app.get('/api/health', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'RentEase API is running successfully!',
    status: 'OK'
  });
});

const PORT = process.env.PORT || 5000;

// Connect database before starting server
const startServer = async () => {
  await connectDB();

  app.listen(PORT, () => {
    console.log(`RentEase server running on port ${PORT}`);
  });
};

startServer();
