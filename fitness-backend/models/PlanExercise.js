const mongoose = require('mongoose');
const planExerciseSchema = new mongoose.Schema({
  workoutPlanId:   { type: mongoose.Schema.Types.ObjectId, ref: 'WorkoutPlan', required: true },
  exerciseId:      { type: mongoose.Schema.Types.ObjectId, ref: 'Exercise', required: true },
  sets:            { type: Number, default: 3 },
  reps:            { type: Number, default: 10 },
  restTimeSeconds: { type: Number, default: 60 },
  dayOfWeek:       { type: String, default: 'Monday' },
}, { timestamps: true });
module.exports = mongoose.model('PlanExercise', planExerciseSchema);
