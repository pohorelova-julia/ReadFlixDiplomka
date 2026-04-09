// backend/migrate-stats.js
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, 'data/db.json');
const db = JSON.parse(fs.readFileSync(dbPath, 'utf-8'));

if (!db.stats) db.stats = [];

// Для кожного користувача підрахуємо загальну кількість сторінок з прогресу
const userPages = {};

db.progress.forEach(progress => {
    const userId = progress.userId;
    const pagesRead = progress.pagesRead || 0;
    if (!userPages[userId]) userPages[userId] = 0;
    userPages[userId] += pagesRead;
});

// Додаємо ці сторінки в stats за сьогоднішню дату (або за дату останнього оновлення)
const today = new Date().toISOString().slice(0, 10);

for (const [userId, totalPages] of Object.entries(userPages)) {
    if (totalPages === 0) continue;

    // Перевіряємо, чи вже є запис за сьогодні
    const existing = db.stats.find(s => s.userId === userId && s.date === today);
    if (existing) {
        existing.pages += totalPages;
    } else {
        db.stats.push({
            id: Date.now().toString() + '-' + userId,
            userId,
            date: today,
            pages: totalPages
        });
    }
}

fs.writeFileSync(dbPath, JSON.stringify(db, null, 2));
console.log('Міграцію виконано. Сторінки додані в stats.');