const bcrypt = require('bcryptjs');
const User = require('../models/User');

const createAdmin = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.send('Email already exists!');
    await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'ADMIN' });
    res.send('ADMIN account created successfully!');
  } catch (err) { res.status(500).send(err.message); }
};

const createTrainer = async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email })) return res.send('Email already exists!');
    await User.create({ name, email, password: await bcrypt.hash(password, 10), role: 'TRAINER' });
    res.send('TRAINER account created successfully!');
  } catch (err) { res.status(500).send(err.message); }
};

const deleteTrainer = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.send('Trainer not found!');
    if (user.role !== 'TRAINER') return res.send('User is not a trainer!');
    await User.updateMany({ assignedTrainerId: user._id }, { $set: { assignedTrainerId: null } });
    await User.findByIdAndDelete(req.params.id);
    res.send('Trainer deleted successfully!');
  } catch (err) { res.status(500).send(err.message); }
};

const deleteAdmin = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.send('Admin not found!');
    if (user.role !== 'ADMIN') return res.send('User is not an admin!');
    await User.findByIdAndDelete(req.params.id);
    res.send('Admin deleted successfully!');
  } catch (err) { res.status(500).send(err.message); }
};

const deleteClient = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.send('Client not found!');
    if (user.role !== 'CLIENT') return res.send('User is not a client!');
    await User.findByIdAndDelete(req.params.id);
    res.send('Client deleted successfully!');
  } catch (err) { res.status(500).send(err.message); }
};

const assignTrainer = async (req, res) => {
  try {
    const { clientId, trainerId } = req.body;
    const client = await User.findById(clientId);
    const trainer = await User.findById(trainerId);
    if (!client) return res.status(400).send(`Client not found with ID: ${clientId}`);
    if (!trainer) return res.status(400).send(`Trainer not found with ID: ${trainerId}`);
    if (client.role !== 'CLIENT') return res.status(400).send(`User with ID ${clientId} is not a CLIENT.`);
    if (trainer.role !== 'TRAINER') return res.status(400).send(`User with ID ${trainerId} is not a TRAINER.`);
    client.assignedTrainerId = trainer._id;
    await client.save();
    res.send(`Client ${client.name} assigned to Trainer ${trainer.name} successfully!`);
  } catch (err) { res.status(500).send(err.message); }
};

const modifyAssignedTrainer = async (req, res) => {
  try {
    const { clientId, trainerId } = req.body;
    const client = await User.findById(clientId);
    const trainer = await User.findById(trainerId);
    if (!client) return res.status(400).send(`Client not found with ID: ${clientId}`);
    if (!trainer) return res.status(400).send(`Trainer not found with ID: ${trainerId}`);
    client.assignedTrainerId = trainer._id;
    await client.save();
    res.send(`Trainer for client ${client.name} modified to ${trainer.name} successfully!`);
  } catch (err) { res.status(500).send(err.message); }
};

const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 0;
    const size = parseInt(req.query.size) || 10;
    const sortBy = req.query.sortBy === 'id' ? '_id' : (req.query.sortBy || '_id');
    const sortDir = req.query.sortDir === 'desc' ? -1 : 1;
    const total = await User.countDocuments();
    const users = await User.find().sort({ [sortBy]: sortDir }).skip(page * size).limit(size).lean();
    res.json({
      content: users.map(u => ({ id: u._id, name: u.name, email: u.email, role: u.role, assignedTrainerId: u.assignedTrainerId || null })),
      totalElements: total, totalPages: Math.ceil(total / size), number: page, size,
    });
  } catch (err) { res.status(500).send(err.message); }
};

const getAllClients = async (req, res) => {
  try {
    const clients = await User.find({ role: 'CLIENT' }).lean();
    res.json(clients.map(u => ({ ...u, id: u._id })));
  } catch (err) { res.status(500).send(err.message); }
};

const getAllTrainers = async (req, res) => {
  try {
    const trainers = await User.find({ role: 'TRAINER' }).lean();
    res.json(trainers.map(u => ({ ...u, id: u._id })));
  } catch (err) { res.status(500).send(err.message); }
};

module.exports = { createAdmin, createTrainer, deleteTrainer, deleteAdmin, deleteClient, assignTrainer, modifyAssignedTrainer, getAllUsers, getAllClients, getAllTrainers };
