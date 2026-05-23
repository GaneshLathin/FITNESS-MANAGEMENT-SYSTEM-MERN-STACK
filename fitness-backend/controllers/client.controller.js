const User = require('../models/User');
const WorkoutPlan = require('../models/WorkoutPlan');
const PlanExercise = require('../models/PlanExercise');
const Exercise = require('../models/Exercise');
const ClientWorkoutAssignment = require('../models/ClientWorkoutAssignment');
const ProgressLog = require('../models/ProgressLog');
const Notification = require('../models/Notification');

const getMyProfile = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.user.email }).lean();
    if (!user) return res.status(404).send('Client not found');
    const { password, ...safeUser } = user;
    res.json({ ...safeUser, id: user._id });
  } catch (err) { res.status(500).send(err.message); }
};

const updateMyProfile = async (req, res) => {
  try {
    const { name, email } = req.body;
    const user = await User.findOne({ email: req.user.email });
    if (!user) return res.status(404).send('User not found');
    if (name) user.name = name;
    if (email) user.email = email;
    await user.save();
    const { password, ...safeUser } = user.toObject();
    res.json({ ...safeUser, id: user._id });
  } catch (err) { res.status(500).send(err.message); }
};

const getMyTrainer = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    if (!client) return res.status(404).send('Client not found');
    if (!client.assignedTrainerId) return res.status(404).send('No trainer assigned for this client');
    const trainer = await User.findById(client.assignedTrainerId).lean();
    if (!trainer) return res.status(404).send('Assigned trainer not found');
    const { password, ...safeTrainer } = trainer;
    res.json({ ...safeTrainer, id: trainer._id });
  } catch (err) { res.status(500).send(err.message); }
};

const getMyWorkoutPlan = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    if (!client) return res.status(404).send('Client not found');
    const assignments = await ClientWorkoutAssignment.find({ clientId: client._id }).sort({ _id: 1 }).lean();
    if (!assignments.length) return res.status(404).send('No workout plan assigned for this client');
    const latestAssignment = assignments[assignments.length - 1];
    const plan = await WorkoutPlan.findById(latestAssignment.workoutPlanId).lean();
    if (!plan) return res.status(404).send('Workout plan not found');
    const planExercises = await PlanExercise.find({ workoutPlanId: plan._id }).lean();
    const groupedByDay = {};
    for (const pe of planExercises) {
      const exercise = await Exercise.findById(pe.exerciseId).lean();
      if (!exercise) continue;
      const today = new Date(); today.setHours(0, 0, 0, 0);
      const tomorrow = new Date(today); tomorrow.setDate(tomorrow.getDate() + 1);
      const todayLogs = await ProgressLog.find({ clientId: client._id, planExerciseId: pe._id, logTime: { $gte: today, $lt: tomorrow } });
      const totalRepsCompleted = todayLogs.reduce((sum, l) => sum + l.repsCompleted, 0);
      const isCompleted = totalRepsCompleted >= (pe.sets * pe.reps);
      const exerciseView = { id: pe._id, name: exercise.name, description: exercise.description, targetMuscles: exercise.targetMuscles, sets: pe.sets, reps: pe.reps, restTimeSeconds: pe.restTimeSeconds, completed: isCompleted };
      const day = pe.dayOfWeek || 'Unscheduled';
      if (!groupedByDay[day]) groupedByDay[day] = [];
      groupedByDay[day].push(exerciseView);
    }
    const days = Object.entries(groupedByDay).map(([dayOfWeek, exercises]) => ({ dayOfWeek, exercises }));
    res.json({ planName: plan.name, days });
  } catch (err) { res.status(500).send(err.message); }
};

const getMyNotifications = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    const notifications = await Notification.find({ userId: client._id }).sort({ createdAt: -1 }).lean();
    res.json(notifications.map(n => ({ ...n, id: n._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const markNotificationRead = async (req, res) => {
  try {
    const n = await Notification.findById(req.params.id);
    if (!n) return res.status(404).send('Notification not found');
    n.isRead = true; await n.save();
    res.status(200).send();
  } catch (err) { res.status(500).send(err.message); }
};

const sendMessageToTrainer = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    if (!client.assignedTrainerId) return res.status(404).send('No trainer assigned');
    await Notification.create({ userId: client.assignedTrainerId, message: `Message from ${client.name}: ${req.query.message}` });
    res.send('Message sent to trainer.');
  } catch (err) { res.status(500).send(err.message); }
};

const requestNewPlan = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    if (!client.assignedTrainerId) return res.status(404).send('No trainer assigned');
    let msg = `New workout plan requested by ${client.name}`;
    if (req.query.notes) msg += ` (Notes: ${req.query.notes})`;
    await Notification.create({ userId: client.assignedTrainerId, message: msg });
    res.send('New workout plan request sent.');
  } catch (err) { res.status(500).send(err.message); }
};

const requestDifficultyChange = async (req, res) => {
  try {
    const client = await User.findOne({ email: req.user.email }).lean();
    if (!client.assignedTrainerId) return res.status(404).send('No trainer assigned');
    await Notification.create({ userId: client.assignedTrainerId, message: `Difficulty change requested by ${client.name} → ${req.query.difficultyLevel}` });
    res.send('Difficulty adjustment request sent.');
  } catch (err) { res.status(500).send(err.message); }
};

module.exports = { getMyProfile, updateMyProfile, getMyTrainer, getMyWorkoutPlan, getMyNotifications, markNotificationRead, sendMessageToTrainer, requestNewPlan, requestDifficultyChange };
