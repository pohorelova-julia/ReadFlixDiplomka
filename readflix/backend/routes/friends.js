// backend/routes/friends.js
const express = require("express");
const fs = require("fs");
const path = require("path");
const authMiddleware = require("../middleware/authMiddleware");

const router = express.Router();
const dbPath = path.join(__dirname, "../data/db.json");

function readDB() {
    try {
        const data = fs.readFileSync(dbPath, "utf-8");
        const db = JSON.parse(data);
        db.users = db.users || [];
        db.friendRequests = db.friendRequests || [];
        db.friendships = db.friendships || [];
        return db;
    } catch (error) {
        console.error("Помилка читання БД:", error);
        return { users: [], friendRequests: [], friendships: [] };
    }
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

// Пошук користувачів за іменем або email (виключаючи себе)
router.get("/search", authMiddleware, (req, res) => {
    const { q } = req.query;
    if (!q || q.trim().length < 2) {
        return res.json([]);
    }
    const db = readDB();
    const currentUserId = req.user.id;
    const searchTerm = q.toLowerCase();
    const results = db.users.filter(u => {
        if (u.id === currentUserId) return false;
        return u.name.toLowerCase().includes(searchTerm) ||
            u.email.toLowerCase().includes(searchTerm);
    }).map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        createdAt: u.createdAt
    }));
    res.json(results);
});

// Отримати список друзів поточного користувача
router.get("/", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const friendships = db.friendships.filter(f =>
        f.userId === userId || f.friendId === userId
    );
    const friendIds = friendships.map(f =>
        f.userId === userId ? f.friendId : f.userId
    );
    const friends = db.users.filter(u => friendIds.includes(u.id))
        .map(u => ({
            id: u.id,
            name: u.name,
            email: u.email,
            createdAt: u.createdAt
        }));
    res.json(friends);
});

// Отримати вхідні запити на дружбу
router.get("/requests/incoming", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const requests = db.friendRequests.filter(r =>
        r.toUserId === userId && r.status === "pending"
    );
    const enriched = requests.map(r => {
        const fromUser = db.users.find(u => u.id === r.fromUserId);
        return {
            id: r.id,
            fromUser: fromUser ? { id: fromUser.id, name: fromUser.name, email: fromUser.email } : null,
            createdAt: r.createdAt
        };
    }).filter(r => r.fromUser);
    res.json(enriched);
});

// Отримати вихідні запити (очікують)
router.get("/requests/outgoing", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const requests = db.friendRequests.filter(r =>
        r.fromUserId === userId && r.status === "pending"
    );
    const enriched = requests.map(r => {
        const toUser = db.users.find(u => u.id === r.toUserId);
        return {
            id: r.id,
            toUser: toUser ? { id: toUser.id, name: toUser.name, email: toUser.email } : null,
            createdAt: r.createdAt
        };
    }).filter(r => r.toUser);
    res.json(enriched);
});

// Надіслати запит на дружбу
router.post("/request/:userId", authMiddleware, (req, res) => {
    const db = readDB();
    const fromUserId = req.user.id;
    const toUserId = req.params.userId;

    if (fromUserId === toUserId) {
        return res.status(400).json({ message: "Не можна додати себе в друзі" });
    }

    const toUser = db.users.find(u => u.id === toUserId);
    if (!toUser) {
        return res.status(404).json({ message: "Користувача не знайдено" });
    }

    // Перевірити, чи вони вже друзі
    const alreadyFriends = db.friendships.some(f =>
        (f.userId === fromUserId && f.friendId === toUserId) ||
        (f.userId === toUserId && f.friendId === fromUserId)
    );
    if (alreadyFriends) {
        return res.status(400).json({ message: "Ви вже друзі" });
    }

    // Перевірити, чи вже є активний запит
    const existingRequest = db.friendRequests.find(r =>
        r.fromUserId === fromUserId && r.toUserId === toUserId && r.status === "pending"
    );
    if (existingRequest) {
        return res.status(400).json({ message: "Запит уже надіслано" });
    }

    // Перевірити, чи є зустрічний запит (від toUser до fromUser) - тоді автоматично прийняти
    const reverseRequest = db.friendRequests.find(r =>
        r.fromUserId === toUserId && r.toUserId === fromUserId && r.status === "pending"
    );
    if (reverseRequest) {
        // Приймаємо дружбу
        reverseRequest.status = "accepted";
        db.friendships.push({
            id: Date.now().toString(),
            userId: fromUserId,
            friendId: toUserId,
            createdAt: new Date().toISOString()
        });
        writeDB(db);
        return res.json({ message: "Дружбу підтверджено автоматично", status: "accepted" });
    }

    const newRequest = {
        id: Date.now().toString(),
        fromUserId,
        toUserId,
        status: "pending",
        createdAt: new Date().toISOString()
    };
    db.friendRequests.push(newRequest);
    writeDB(db);
    res.status(201).json({ message: "Запит надіслано", requestId: newRequest.id });
});

// Прийняти запит
router.post("/request/:requestId/accept", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const requestId = req.params.requestId;

    const request = db.friendRequests.find(r => r.id === requestId);
    if (!request) {
        return res.status(404).json({ message: "Запит не знайдено" });
    }
    if (request.toUserId !== userId) {
        return res.status(403).json({ message: "Немає прав" });
    }
    if (request.status !== "pending") {
        return res.status(400).json({ message: "Запит уже оброблено" });
    }

    request.status = "accepted";
    db.friendships.push({
        id: Date.now().toString(),
        userId: request.fromUserId,
        friendId: request.toUserId,
        createdAt: new Date().toISOString()
    });
    writeDB(db);
    res.json({ message: "Запит прийнято" });
});

// Відхилити запит
router.post("/request/:requestId/reject", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const requestId = req.params.requestId;

    const request = db.friendRequests.find(r => r.id === requestId);
    if (!request) {
        return res.status(404).json({ message: "Запит не знайдено" });
    }
    if (request.toUserId !== userId) {
        return res.status(403).json({ message: "Немає прав" });
    }
    if (request.status !== "pending") {
        return res.status(400).json({ message: "Запит уже оброблено" });
    }

    request.status = "rejected";
    writeDB(db);
    res.json({ message: "Запит відхилено" });
});

// Скасувати вихідний запит
router.delete("/request/:requestId", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const requestId = req.params.requestId;

    const requestIndex = db.friendRequests.findIndex(r =>
        r.id === requestId && r.fromUserId === userId && r.status === "pending"
    );
    if (requestIndex === -1) {
        return res.status(404).json({ message: "Запит не знайдено або не можна скасувати" });
    }

    db.friendRequests.splice(requestIndex, 1);
    writeDB(db);
    res.json({ message: "Запит скасовано" });
});

// Видалити друга
router.delete("/:friendId", authMiddleware, (req, res) => {
    const db = readDB();
    const userId = req.user.id;
    const friendId = req.params.friendId;

    const friendshipIndex = db.friendships.findIndex(f =>
        (f.userId === userId && f.friendId === friendId) ||
        (f.userId === friendId && f.friendId === userId)
    );
    if (friendshipIndex === -1) {
        return res.status(404).json({ message: "Друга не знайдено" });
    }

    db.friendships.splice(friendshipIndex, 1);
    writeDB(db);
    res.json({ message: "Друга видалено" });
});

module.exports = router;