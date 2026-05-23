const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.status(409).send('Email already registered!');
    let role = 'CLIENT';
    const authHeader = req.headers['authorization'];
    if (authHeader && authHeader.startsWith('Bearer ')) {
      try {
        const decoded = jwt.verify(authHeader.substring(7), process.env.JWT_SECRET);
        if (decoded.role === 'ADMIN') role = 'TRAINER';
      } catch (_) {}
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    await User.create({ name, email, password: hashedPassword, role });
    return res.status(201).send('User registered successfully!');
  } catch (err) {
    return res.status(500).send('Internal server error');
  }
};

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(401).send('Invalid email or password!');
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).send('Invalid email or password!');
    const token = jwt.sign(
      { sub: user.email, role: user.role, userId: user._id.toString() },
      process.env.JWT_SECRET,
      { expiresIn: '10h' }
    );
    return res.json({ token, role: user.role });
  } catch (err) {
    return res.status(500).send('Internal server error');
  }
};

module.exports = { register, login };
