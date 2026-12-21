const mongoose = require('mongoose');

let cachedPromise = null;

const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  // Reuse active connection across warm Vercel serverless invocations
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!cachedPromise) {
    mongoose.set('strictQuery', true);
    cachedPromise = mongoose
      .connect(mongoUri, {
        autoIndex: process.env.NODE_ENV !== 'production',
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        if (process.env.NODE_ENV !== 'test') {
          console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
        }
        return conn;
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  return cachedPromise;
};

module.exports = connectDB;
