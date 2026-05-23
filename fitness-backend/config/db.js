const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('MongoDB Connected:', mongoose.connection.host);

    // Seed default admin after DB is ready
    const seedAdmin = require('./seed');
    await seedAdmin();
  } catch (err) {
    console.error('MongoDB Connection Error:', err.message);
    process.exit(1);
  }
};

module.exports = connectDB;
