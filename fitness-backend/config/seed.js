const bcrypt = require('bcryptjs');
const User = require('../models/User');

const seedAdmin = async () => {
  try {
    const email = 'selvaraj06061974@gmail.com';
    const hashedPassword = await bcrypt.hash('Ganesh@2006', 10);
    const existing = await User.findOne({ email });
    if (existing) {
      existing.password = hashedPassword;
      existing.role = 'ADMIN';
      await existing.save();
      console.log('✅ Default admin updated/verified successfully in DB:', email);
    } else {
      await User.create({
        name: 'Admin',
        email,
        password: hashedPassword,
        role: 'ADMIN',
      });
      console.log('✅ Default admin created successfully in DB:', email);
    }
  } catch (err) {
    console.error('❌ Admin seed error:', err.message);
  }
};

module.exports = seedAdmin;
