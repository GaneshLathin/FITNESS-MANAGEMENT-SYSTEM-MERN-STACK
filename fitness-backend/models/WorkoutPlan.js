const mongoose = require('mongoose');
const workoutPlanSchema = new mongoose.Schema({
  trainerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  name:      { type: String, required: true },
}, { timestamps: true });
module.exports = mongoose.model('WorkoutPlan', workoutPlanSchema);
