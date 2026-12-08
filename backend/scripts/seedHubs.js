require('dotenv').config();
const mongoose = require('mongoose');
const Hub = require('../models/Hub');

const seedData = [
  {
    name: 'Mumbai Central Hub',
    city: 'Mumbai',
    pincode: '400001',
    isOperational: true,
  },
  {
    name: 'Delhi NCR Gateway',
    city: 'New Delhi',
    pincode: '110001',
    isOperational: true,
  },
  {
    name: 'Bengaluru Tech Hub',
    city: 'Bengaluru',
    pincode: '560001',
    isOperational: true,
  },
  {
    name: 'Ahmedabad West Depot',
    city: 'Ahmedabad',
    pincode: '380001',
    isOperational: false,
  },
];

const seedHubs = async () => {
  if (!process.env.MONGO_URI) {
    console.error('Missing MONGO_URI environment variable.');
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB for hub seeding.');

    for (const hub of seedData) {
      await Hub.findOneAndUpdate(
        { name: hub.name, pincode: hub.pincode },
        { $set: hub },
        { upsert: true, new: true, runValidators: true }
      );
    }

    const total = await Hub.countDocuments();
    const inactive = await Hub.countDocuments({ isOperational: false });
    console.log(`Hub seeding complete. Total hubs: ${total}, Non-operational: ${inactive}`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Hub seeding failed:', err.message);
    process.exit(1);
  }
};

seedHubs();
