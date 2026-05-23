const User = require('../models/User');
const WorkoutPlan = require('../models/WorkoutPlan');
const PlanExercise = require('../models/PlanExercise');
const Exercise = require('../models/Exercise');
const ClientWorkoutAssignment = require('../models/ClientWorkoutAssignment');
const ProgressLog = require('../models/ProgressLog');
const Notification = require('../models/Notification');
const Feedback = require('../models/Feedback');

const listExercises = async (req, res) => {
  try {
    const exercises = await Exercise.find().lean();
    res.json(exercises.map(e => ({ ...e, id: e._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const getMyClients = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    if (!trainer) return res.status(403).send('Not a trainer');
    const clients = await User.find({ assignedTrainerId: trainer._id }).lean();
    if (!clients.length) return res.status(204).send();
    res.json(clients.map(u => ({ ...u, id: u._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const createWorkoutPlan = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const { name, exercises } = req.body;
    const plan = await WorkoutPlan.create({ trainerId: trainer._id, name });
    for (const ex of exercises) {
      const exercise = await Exercise.findById(ex.exerciseId);
      if (!exercise) return res.status(400).send(`Exercise not found: ${ex.exerciseId}`);
      await PlanExercise.create({ workoutPlanId: plan._id, exerciseId: exercise._id, sets: ex.sets, reps: ex.reps, restTimeSeconds: ex.restTimeSeconds, dayOfWeek: ex.dayOfWeek });
    }
    res.json({ ...plan.toObject(), id: plan._id });
  } catch (err) { res.status(500).send(err.message); }
};

const updateWorkoutPlan = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const plan = await WorkoutPlan.findById(req.params.planId);
    if (!plan) return res.status(404).send('Workout plan not found');
    if (plan.trainerId.toString() !== trainer._id.toString()) return res.status(403).send('Not authorized');
    const { name, exercises } = req.body;
    plan.name = name; await plan.save();
    await PlanExercise.deleteMany({ workoutPlanId: plan._id });
    for (const ex of exercises) {
      const exercise = await Exercise.findById(ex.exerciseId);
      if (!exercise) return res.status(400).send(`Exercise not found: ${ex.exerciseId}`);
      await PlanExercise.create({ workoutPlanId: plan._id, exerciseId: exercise._id, sets: ex.sets, reps: ex.reps, restTimeSeconds: ex.restTimeSeconds, dayOfWeek: ex.dayOfWeek });
    }
    res.json({ ...plan.toObject(), id: plan._id });
  } catch (err) { res.status(500).send(err.message); }
};

const updatePlanExercise = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const pe = await PlanExercise.findById(req.params.planExerciseId);
    if (!pe) return res.status(404).send('Plan exercise not found');
    const plan = await WorkoutPlan.findById(pe.workoutPlanId);
    if (plan.trainerId.toString() !== trainer._id.toString()) return res.status(403).send('Not authorized');
    const { sets, reps, restTimeSeconds, dayOfWeek } = req.body;
    pe.sets = sets; pe.reps = reps; pe.restTimeSeconds = restTimeSeconds; pe.dayOfWeek = dayOfWeek;
    await pe.save();
    res.status(200).send();
  } catch (err) { res.status(500).send(err.message); }
};

const getAllWorkoutPlans = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const plans = await WorkoutPlan.find({ trainerId: trainer._id }).lean();
    if (!plans.length) return res.status(204).send();
    res.json(plans.map(p => ({ ...p, id: p._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const getWorkoutPlanById = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const plan = await WorkoutPlan.findById(req.params.planId);
    if (!plan) return res.status(404).send('Workout plan not found');
    if (plan.trainerId.toString() !== trainer._id.toString()) return res.status(403).send('Unauthorized');
    const planExercises = await PlanExercise.find({ workoutPlanId: plan._id }).lean();
    const exerciseDetails = await Promise.all(planExercises.map(async pe => {
      const exercise = await Exercise.findById(pe.exerciseId).lean();
      return { planExerciseId: pe._id, name: exercise.name, description: exercise.description, targetMuscles: exercise.targetMuscles, sets: pe.sets, reps: pe.reps, restTimeSeconds: pe.restTimeSeconds, dayOfWeek: pe.dayOfWeek };
    }));
    res.json({ planId: plan._id, name: plan.name, exercises: exerciseDetails });
  } catch (err) { res.status(500).send(err.message); }
};

const assignPlan = async (req, res) => {
  try {
    const { clientId, planId } = req.query;
    const planExists = await WorkoutPlan.findById(planId);
    if (!planExists) return res.status(400).send('Plan not found');
    await ClientWorkoutAssignment.create({ clientId, workoutPlanId: planId });
    await Notification.create({ userId: clientId, message: 'A new workout plan has been assigned to you!' });
    res.status(200).send();
  } catch (err) { res.status(500).send(err.message); }
};

const getAllWorkoutPlansWithClients = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const plans = await WorkoutPlan.find({ trainerId: trainer._id }).lean();
    if (!plans.length) return res.status(204).send();
    const dtos = await Promise.all(plans.map(async plan => {
      const assignments = await ClientWorkoutAssignment.find({ workoutPlanId: plan._id }).lean();
      const clientInfos = (await Promise.all(assignments.map(async a => {
        const client = await User.findById(a.clientId).lean();
        if (!client) return null;
        return { clientId: client._id, clientName: client.name, clientEmail: client.email };
      }))).filter(Boolean);
      return { planId: plan._id, planName: plan.name, clients: clientInfos };
    }));
    res.json(dtos);
  } catch (err) { res.status(500).send(err.message); }
};

const deleteWorkoutPlan = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const plan = await WorkoutPlan.findById(req.params.planId);
    if (!plan) return res.status(404).send('Workout plan not found');
    if (plan.trainerId.toString() !== trainer._id.toString()) return res.status(403).send('Not authorized');
    await PlanExercise.deleteMany({ workoutPlanId: plan._id });
    await ClientWorkoutAssignment.deleteMany({ workoutPlanId: plan._id });
    await WorkoutPlan.findByIdAndDelete(plan._id);
    res.status(204).send();
  } catch (err) { res.status(500).send(err.message); }
};

const getClientProgressDetail = async (req, res) => {
  try {
    const clientId = req.params.clientId;
    const client = await User.findById(clientId);
    if (!client) return res.status(404).send('Client not found');
    const logs = await ProgressLog.find({ clientId }).lean();
    const dailyMap = {};
    logs.forEach(log => {
      const dateStr = new Date(log.logTime).toISOString().split('T')[0];
      if (!dailyMap[dateStr]) dailyMap[dateStr] = { totalReps: 0, totalWeightLifted: 0 };
      dailyMap[dateStr].totalReps += log.repsCompleted;
      dailyMap[dateStr].totalWeightLifted += log.weightLifted;
    });
    const dailyProgress = Object.entries(dailyMap).map(([date, v]) => ({ date, ...v })).sort((a, b) => a.date.localeCompare(b.date));
    const exMap = {};
    for (const log of logs) {
      const pe = await PlanExercise.findById(log.planExerciseId).lean();
      if (!pe) continue;
      const exercise = await Exercise.findById(pe.exerciseId).lean();
      if (!exercise) continue;
      const name = exercise.name;
      if (!exMap[name]) exMap[name] = { totalReps: 0, totalWeightLifted: 0 };
      exMap[name].totalReps += log.repsCompleted;
      exMap[name].totalWeightLifted += log.weightLifted;
    }
    const exerciseProgress = Object.entries(exMap).map(([exerciseName, v]) => ({ exerciseName, ...v }));
    res.json({ clientId: client._id, clientName: client.name, dailyProgress, exerciseProgress });
  } catch (err) { res.status(500).send(err.message); }
};

const getExerciseProgressReport = async (req, res) => {
  try {
    const { clientId, planExerciseId } = req.params;
    const pe = await PlanExercise.findById(planExerciseId);
    if (!pe) return res.status(404).send('Plan exercise not found');
    const exercise = await Exercise.findById(pe.exerciseId);
    if (!exercise) return res.status(404).send('Exercise not found');
    const logs = await ProgressLog.find({ clientId, planExerciseId }).sort({ logTime: 1 }).lean();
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

const giveFeedback = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const client = await User.findById(req.params.clientId);
    if (!client) return res.status(404).send('Client not found');
    const feedback = await Feedback.create({ trainerId: trainer._id, clientId: client._id, comments: req.body.comments, rating: req.body.rating, givenAt: new Date() });
    await Notification.create({ userId: client._id, message: `You received new feedback from your trainer ${trainer.name}: ${req.body.comments}` });
    res.json({ ...feedback.toObject(), id: feedback._id });
  } catch (err) { res.status(500).send(err.message); }
};

const getTrainerNotifications = async (req, res) => {
  try {
    const trainer = await User.findOne({ email: req.user.email });
    const notifications = await Notification.find({ userId: trainer._id }).sort({ createdAt: -1 }).lean();
    res.json(notifications.map(n => ({ ...n, id: n._id })));
  } catch (err) { res.status(500).send(err.message); }
};

module.exports = { listExercises, getMyClients, createWorkoutPlan, updateWorkoutPlan, updatePlanExercise, getAllWorkoutPlans, getWorkoutPlanById, assignPlan, getAllWorkoutPlansWithClients, deleteWorkoutPlan, getClientProgressDetail, getExerciseProgressReport, giveFeedback, getTrainerNotifications };
