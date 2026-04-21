const jwt = require("jsonwebtoken");

module.exports = function (req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
        return res.status(401).json({ message: "Немає токена" });
    }

    const token = authHeader.split(" ")[1];
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        if (decoded.role !== "admin") {
            return res.status(403).json({ message: "Доступ заборонено. Потрібні права адміністратора" });
        }
        req.user = decoded;
        next();
    } catch (err) {
        return res.status(401).json({ message: "Недійсний токен" });
    }
};