const mongoose = require('mongoose');
const otpSchema = new mongoose.Schema({
  email:      { type: String, required: true },
  otpCode:    { type: String, required: true },
  expiryTime: { type: Date, required: true },
  used:       { type: Boolean, default: false },
});
module.exports = mongoose.model('Otp', otpSchema);
