require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const Customer = require('../models/Customer');

const seedUsers = async () => {
  const requiredEnvVars = [
    'MONGO_URI',
    'SEED_CUSTOMER_PASSWORD',
    'SEED_AGENT_PASSWORD',
  ];
  const missingEnvVars = requiredEnvVars.filter((key) => !process.env[key]);
  if (missingEnvVars.length > 0) {
    console.error(`Missing required environment variables: ${missingEnvVars.join(', ')}`);
    process.exit(1);
  }

  if (
    process.env.SEED_CUSTOMER_PASSWORD.length < 12 ||
    process.env.SEED_AGENT_PASSWORD.length < 12
  ) {
    console.error('Seed passwords must each be at least 12 characters long.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for user seeding.');

    const customerPassword = await bcrypt.hash(process.env.SEED_CUSTOMER_PASSWORD, 10);
    const agentPassword = await bcrypt.hash(process.env.SEED_AGENT_PASSWORD, 10);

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
