const schedule = require('node-schedule');
const fs = require('fs');
const path = require('path');
const { sendReminderEmail } = require('./utils/emailService');

const dbPath = path.join(__dirname, 'data/db.json');

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Перевіряє нагадування кожну хвилину
function startReminderScheduler() {
    schedule.scheduleJob('* * * * *', async () => {
        console.log('[Scheduler] Перевірка нагадувань...');
        const db = readDB();
        const now = new Date();
        const currentTime = now.toTimeString().slice(0, 5); // HH:MM
        const todayDate = now.toISOString().slice(0, 10);   // YYYY-MM-DD

        const reminders = db.reminders || [];
        for (const reminder of reminders) {
            // Перевіряємо, чи час нагадування збігається з поточним
            if (reminder.time !== currentTime) continue;

            // Перевіряємо, чи не надсилали вже сьогодні
            const lastSentDate = reminder.lastSent ? reminder.lastSent.slice(0, 10) : null;
            if (lastSentDate === todayDate) continue;

            // Надсилаємо email
            const success = await sendReminderEmail(
                reminder.userEmail,
                reminder.userName,
                reminder.time,
                reminder.label
            );

            if (success) {
                reminder.lastSent = new Date().toISOString();
                writeDB(db);
                console.log(`[Scheduler] Нагадування надіслано для ${reminder.userEmail} о ${reminder.time}`);
            }
        }
    });
}

module.exports = { startReminderScheduler };