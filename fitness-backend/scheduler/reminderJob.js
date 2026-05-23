const cron = require('node-cron');
const User = require('../models/User');
const Notification = require('../models/Notification');

const startDailyReminderJob = () => {
  cron.schedule('0 7 * * *', async () => {
    try {
      const clients = await User.find({ role: 'CLIENT' });
      if (clients.length > 0) {
        await Notification.insertMany(clients.map(c => ({
          userId: c._id,
          message: "Reminder: Don't forget to complete your workout today!",
        })));
      }
      console.log(`[Scheduler] Sent reminders to ${clients.length} clients.`);
    } catch (err) {
      console.error('[Scheduler] Error:', err.message);
    }
  });
  console.log('[Scheduler] Daily workout reminder job scheduled at 7:00 AM');
};

module.exports = { startDailyReminderJob };
