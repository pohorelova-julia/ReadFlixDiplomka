const passport = require('passport');
const GoogleStrategy = require('passport-google-oauth20').Strategy;
const fs = require('fs');
const path = require('path');

const dbPath = path.join(__dirname, '../data/db.json');

function readDB() {
    return JSON.parse(fs.readFileSync(dbPath, 'utf-8'));
}

function writeDB(data) {
    fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
}

passport.use(new GoogleStrategy({
        clientID: process.env.GOOGLE_CLIENT_ID,
        clientSecret: process.env.GOOGLE_CLIENT_SECRET,
        callbackURL: process.env.GOOGLE_CALLBACK_URL || "http://localhost:5000/api/auth/google/callback",
        passReqToCallback: true
    },
    async (req, accessToken, refreshToken, profile, done) => {
        try {
            const db = readDB();
            const email = profile.emails[0].value;

            // Шукаємо користувача за email
            let user = db.users.find(u => u.email.toLowerCase() === email.toLowerCase());

            if (user) {
                // Якщо знайдено, але він зареєстрований без Google, можна оновити googleId
                if (!user.googleId) {
                    user.googleId = profile.id;
                    user.authProvider = 'google';
                    writeDB(db);
                }
                return done(null, user);
            }

            // Якщо не знайдено – створюємо нового
            const newUser = {
                id: Date.now().toString(),
                name: profile.displayName,
                email: email,
                password: null,                         // Google-користувачі не мають паролю
                createdAt: new Date().toISOString(),
                isProfilePublic: true,
                avatar: profile.photos?.[0]?.value || null,
                role: "user",
                blockedUntil: null,
                warnings: [],
                authProvider: 'google',                // ознака способу входу
                googleId: profile.id
            };

            db.users.push(newUser);
            writeDB(db);

            return done(null, newUser);
        } catch (err) {
            return done(err, null);
        }
    }
));

// Серіалізація та десеріалізація (для сесій не обов'язкові, якщо використовуємо JWT)
passport.serializeUser((user, done) => done(null, user.id));
passport.deserializeUser((id, done) => {
    const db = readDB();
    const user = db.users.find(u => u.id === id);
    done(null, user || null);
});

module.exports = passport;