require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Customer = require('../models/Customer');

const seedUsers = async () => {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI environment variable.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for user seeding.');

    const customerPassword = await bcrypt.hash('Swift@123', 10);
    const agentPassword = await bcrypt.hash('Agent@123', 10);

    await Customer.findOneAndUpdate(
      { email: 'moksita.pandit@swiftparcel.in' },
      {
        $set: {
          name: 'Moksita Pandit',
          email: 'moksita.pandit@swiftparcel.in',
          password: customerPassword,
          phone: '9876543210',
          role: 'customer',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    await Customer.findOneAndUpdate(
      { email: 'agent@swiftparcel.in' },
      {
        $set: {
          name: 'SwiftParcel Operations Agent',
          email: 'agent@swiftparcel.in',
          password: agentPassword,
          phone: '9876500001',
          role: 'agent',
        },
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log('Sample customer (Moksita Pandit) and agent seeded successfully.');
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('User seeding failed:', err.message);
    process.exit(1);
  }
};

seedUsers();
