const bcrypt = require('bcryptjs');
const nodemailer = require('nodemailer');
const User = require('../models/User');
const Otp = require('../models/Otp');

const transporter = nodemailer.createTransport({
  host: process.env.MAIL_HOST,
  port: parseInt(process.env.MAIL_PORT),
  secure: false,
  auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
});

const generateOtp = () => String(100000 + Math.floor(Math.random() * 900000));

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).send('User not found with this email. Please register.');
    const existing = await Otp.findOne({ email }).sort({ expiryTime: -1 });
    if (existing && existing.expiryTime > new Date() && !existing.used) {
      existing.used = true; await existing.save();
    }
    const otpCode = generateOtp();
    const expiryTime = new Date(Date.now() + 5 * 60 * 1000);
    await Otp.create({ email, otpCode, expiryTime, used: false });
    try {
      await transporter.sendMail({
        from: `"${process.env.MAIL_FROM_NAME}" <${process.env.MAIL_FROM_ADDRESS}>`,
        to: email,
        subject: 'Password Reset OTP',
        html: `<p>Your OTP is: <strong>${otpCode}</strong>. Valid for 5 minutes.</p>`,
      });
      res.send('OTP sent to your email. Please check your inbox.');
    } catch (e) {
      res.status(500).send('Failed to send OTP. Please try again later.');
    }
  } catch (err) {
    res.status(500).send('An unexpected error occurred. Please try again.');
  }
};

const resetPassword = async (req, res) => {
  try {
    const { email, otpCode, newPassword } = req.body;
    const user = await User.findOne({ email });
    if (!user) return res.status(400).send('User not found.');
    const otp = await Otp.findOne({ email, otpCode, used: false });
    if (!otp) return res.status(400).send('Invalid or expired OTP.');
    if (otp.expiryTime < new Date()) {
      otp.used = true; await otp.save();
      return res.status(400).send('OTP has expired. Please request a new one.');
    }
    const isSame = await bcrypt.compare(newPassword, user.password);
    if (isSame) return res.status(400).send('New password cannot be the same as the old password.');
    user.password = await bcrypt.hash(newPassword, 10);
    await user.save();
    otp.used = true; await otp.save();
    res.send('Password reset successfully!');
  } catch (err) {
    res.status(500).send('Internal server error');
  }
};

module.exports = { forgotPassword, resetPassword };
