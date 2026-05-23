const User = require('../models/User');
const PlanExercise = require('../models/PlanExercise');
const Exercise = require('../models/Exercise');
const ProgressLog = require('../models/ProgressLog');

const logExercise = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email });
    if (!client) return res.status(404).send('Client not found');
    const { planExerciseId, repsCompleted, weightLifted } = req.body;
    await ProgressLog.create({ clientId: client._id, planExerciseId, repsCompleted, weightLifted: weightLifted || 0, logTime: new Date() });
    res.status(200).send();
  } catch (err) { res.status(500).send(err.message); }
};

const getExerciseHistory = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email });
    if (!client) return res.status(404).send('Client not found');
    const logs = await ProgressLog.find({ clientId: client._id, planExerciseId: req.params.planExerciseId }).sort({ logTime: -1 }).lean();
    res.json(logs.map(l => ({ ...l, id: l._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const getAllProgress = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email });
    if (!client) return res.status(404).send('Client not found');
    const logs = await ProgressLog.find({ clientId: client._id }).sort({ logTime: -1 }).lean();
    res.json(logs.map(l => ({ ...l, id: l._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const getExerciseProgress = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email });
    if (!client) return res.status(404).send('Client not found');
    const { planExerciseId } = req.params;
    const pe = await PlanExercise.findById(planExerciseId);
    if (!pe) return res.status(404).send('PlanExercise not found');
    const exercise = await Exercise.findById(pe.exerciseId);
    if (!exercise) return res.status(404).send('Exercise not found');
    const logs = await ProgressLog.find({ clientId: client._id, planExerciseId }).sort({ logTime: 1 }).lean();
    const dateMap = {};
    logs.forEach(log => {
      const dateStr = new Date(log.logTime).toISOString().split('T')[0];
      if (!dateMap[dateStr]) dateMap[dateStr] = { repsCompleted: 0, weightLifted: 0 };
      dateMap[dateStr].repsCompleted += log.repsCompleted;
      dateMap[dateStr].weightLifted += log.weightLifted;
    });
    const dailyProgress = Object.entries(dateMap).map(([date, v]) => ({ date, ...v })).sort((a, b) => a.date.localeCompare(b.date));
    res.json({ exerciseId: exercise._id, exerciseName: exercise.name, dailyProgress });
  } catch (err) { res.status(500).send(err.message); }
};

module.exports = { logExercise, getExerciseHistory, getAllProgress, getExerciseProgress };
