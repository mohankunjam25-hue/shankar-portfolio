require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const {
  ensureDefaultProfile,
  seedDefaultServicesIfEmpty,
} = require('../services/defaultDataService');

const seedDefaults = async () => {
  try {
    await connectDB();
    const profile = await ensureDefaultProfile();
    console.log(`Profile ready: ${profile.name}`);

    const servicesResult = await seedDefaultServicesIfEmpty();
    if (servicesResult.seeded) {
      console.log(`Seeded ${servicesResult.count} default services.`);
    } else {
      console.log(`Services already exist (${servicesResult.count} records). Skipping.`);
    }
  } catch (err) {
    console.error('Default seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedDefaults();
