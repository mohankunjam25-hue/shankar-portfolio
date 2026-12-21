require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Admin = require('../models/Admin');

const seedAdmin = async () => {
  const name = process.env.ADMIN_NAME || 'Shankar Kashyap';
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!email || !password) {
    console.error(
      'Error: ADMIN_EMAIL and ADMIN_PASSWORD environment variables are required to seed an admin account.'
    );
    console.error(
      'Example: ADMIN_EMAIL=you@example.com ADMIN_PASSWORD="YourStrongPassword123" npm run seed:admin'
    );
    process.exit(1);
  }

  if (password.length < 10) {
    console.error('Error: ADMIN_PASSWORD must be at least 10 characters long.');
    process.exit(1);
  }

  try {
    await connectDB();

    const existing = await Admin.findOne({ email });
    const passwordHash = await Admin.hashPassword(password);

    if (existing) {
      existing.name = name;
      existing.passwordHash = passwordHash;
      await existing.save();
      console.log(`Admin account updated for ${email}`);
    } else {
      await Admin.create({
        name,
        email,
        passwordHash,
        role: 'admin',
      });
      console.log(`Admin account created for ${email}`);
    }
  } catch (err) {
    console.error('Admin seeding failed:', err.message);
    process.exitCode = 1;
  } finally {
    await mongoose.connection.close();
  }
};

seedAdmin();
