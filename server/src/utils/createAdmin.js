
const mongoose = require('mongoose');
require('dotenv').config();

const User = require('../models/User');

const createAdmin = async () => {
  try {
    const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, MONGODB_URI } =
      process.env;

    if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || !MONGODB_URI) {
      throw new Error(
        'ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD and MONGODB_URI are required.'
      );
    }

    if (ADMIN_PASSWORD.length < 8) {
      throw new Error('Admin password must be at least 8 characters.');
    }

    await mongoose.connect(MONGODB_URI);

    const existingAdmin = await User.findOne({ role: 'admin' });

    if (existingAdmin) {
      throw new Error('An Admin account already exists. Creation stopped.');
    }

    const existingUser = await User.findOne({
      email: ADMIN_EMAIL.toLowerCase()
    });

    if (existingUser) {
      throw new Error('This email is already registered.');
    }

    const admin = await User.create({
      name: ADMIN_NAME,
      email: ADMIN_EMAIL,
      password: ADMIN_PASSWORD,
      role: 'admin'
    });

    console.log('Admin account created successfully!');
    console.log('Admin email:', admin.email);
  } catch (error) {
    console.error('Admin creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

createAdmin();
