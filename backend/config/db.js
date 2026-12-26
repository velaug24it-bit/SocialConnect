const mongoose = require('mongoose');

/**
 * Connect to MongoDB using Mongoose.
 * @param {string} [uri] - Optional MongoDB URI override (defaults to process.env.MONGO_URI).
 */
const connectDB = async (uri) => {
  const mongoUri = uri || process.env.MONGO_URI || process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI (or MONGODB_URI) environment variable is not defined.');
  }

  const conn = await mongoose.connect(mongoUri, {
    autoIndex: true,
  });

  if (process.env.NODE_ENV !== 'test') {
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  }

  return conn;
};

module.exports = connectDB;
