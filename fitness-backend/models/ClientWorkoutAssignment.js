const mongoose = require('mongoose');
const assignmentSchema = new mongoose.Schema({
  clientId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  workoutPlanId: { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutPlan', required: true },
}, { timestamps: true });
module.exports = mongoose.model('ClientWorkoutAssignment', assignmentSchema);
