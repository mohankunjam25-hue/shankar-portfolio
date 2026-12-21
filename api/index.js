const app = require('../server/app');
const connectDB = require('../server/config/db');
const {
  ensureDefaultProfile,
  seedDefaultServicesIfEmpty,
} = require('../server/services/defaultDataService');

let seeded = false;

const ensureInitialized = async () => {
  await connectDB();
  if (!seeded) {
    await ensureDefaultProfile();
    await seedDefaultServicesIfEmpty();
    seeded = true;
  }
};

module.exports = async (req, res) => {
  try {
    await ensureInitialized();
    return app(req, res);
  } catch (err) {
    console.error('[Serverless Init Error]', err.message);
    return res.status(500).json({
      success: false,
      message: 'Database connection failed. Please check MONGO_URI and Atlas network access.',
    });
  }
};
