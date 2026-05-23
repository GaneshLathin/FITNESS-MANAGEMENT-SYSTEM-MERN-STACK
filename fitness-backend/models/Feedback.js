const mongoose = require('mongoose');
const feedbackSchema = new mongoose.Schema({
  trainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clientId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  comments:  { type: String, maxlength: 1000 },
  rating:    { type: Number, min: 1, max: 5 },
  givenAt:   { type: Date, default: Date.now },
});
module.exports = mongoose.model('Feedback', feedbackSchema);
