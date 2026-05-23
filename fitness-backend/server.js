require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const seedAdmin = require('./config/seed');
const { startDailyReminderJob } = require('./scheduler/reminderJob');

const authRoutes = require('./routes/auth.routes');
const adminRoutes = require('./routes/admin.routes');
const exerciseRoutes = require('./routes/exercise.routes');
const trainerRoutes = require('./routes/trainer.routes');
const clientRoutes = require('./routes/client.routes');

const app = express();

connectDB();

app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000', 'https://fitness-management-system-omega.vercel.app'],
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Authorization', 'Content-Type', 'Accept'],
  credentials: true,
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use('/api/auth', authRoutes);
app.use('/api/admin/exercises', exerciseRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/trainer', trainerRoutes);
app.use('/api/client', clientRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok', stack: 'MERN' }));

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ message: err.message || 'Internal Server Error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Fitness Management MERN Backend running on http://localhost:${PORT}`);
  startDailyReminderJob();
});
