const mongoose = require('mongoose');
const progressLogSchema = new mongoose.Schema({
  clientId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  planExerciseId:{ type: mongoose.Schema.Types.ObjectId, ref: 'PlanExercise', required: true },
  repsCompleted: { type: Number, default: 0 },
  weightLifted:  { type: Number, default: 0 },
  logTime:       { type: Date, default: Date.now },
}, { timestamps: true });
module.exports = mongoose.model('ProgressLog', progressLogSchema);
