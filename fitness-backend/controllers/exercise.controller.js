const { PutObjectCommand } = require('@aws-sdk/client-s3');
const s3 = require('../config/s3');
const { v4: uuidv4 } = require('uuid');
const Exercise = require('../models/Exercise');
const path = require('path');

const uploadMedia = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    const ext = path.extname(req.file.originalname);
    const key = `${uuidv4()}${ext}`;
    await s3.send(new PutObjectCommand({
      Bucket: process.env.AWS_BUCKET, Key: key,
      Body: req.file.buffer, ContentType: req.file.mimetype,
    }));
    const url = `https://${process.env.AWS_BUCKET}.s3.${process.env.AWS_REGION}.amazonaws.com/${key}`;
    res.json({ url });
  } catch (err) {
    console.error('S3 upload error:', err);
    res.status(500).json({ error: 'Failed to upload to S3' });
  }
};

const createExercise = async (req, res) => {
  try {
    const { name, description, targetMuscles, mediaUrl } = req.body;
    const exercise = await Exercise.create({ name, description, targetMuscles, mediaUrl });
    res.json({ ...exercise.toObject(), id: exercise._id });
  } catch (err) { res.status(500).send(err.message); }
};

const updateExercise = async (req, res) => {
  try {
    const { name, description, targetMuscles, mediaUrl } = req.body;
    const exercise = await Exercise.findByIdAndUpdate(req.params.id, { name, description, targetMuscles, mediaUrl }, { new: true });
    if (!exercise) return res.status(404).send('Exercise not found');
    res.json({ ...exercise.toObject(), id: exercise._id });
  } catch (err) { res.status(500).send(err.message); }
};

const deleteExercise = async (req, res) => {
  try {
    const exercise = await Exercise.findByIdAndDelete(req.params.id);
    if (!exercise) return res.status(404).send('Exercise not found');
    res.status(204).send();
  } catch (err) { res.status(500).send(err.message); }
};

const listExercises = async (req, res) => {
  try {
    const exercises = await Exercise.find().lean();
    res.json(exercises.map(e => ({ ...e, id: e._id })));
  } catch (err) { res.status(500).send(err.message); }
};

module.exports = { uploadMedia, createExercise, updateExercise, deleteExercise, listExercises };
