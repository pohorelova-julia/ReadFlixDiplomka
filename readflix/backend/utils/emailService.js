const nodemailer = require('nodemailer');

let transporter = null;

function getTransporter() {
    if (!transporter) {
        transporter = nodemailer.createTransport({
            host: process.env.SMTP_HOST || 'smtp.gmail.com',
            port: parseInt(process.env.SMTP_PORT) || 587,
            secure: false,
            auth: {
                user: process.env.EMAIL_USER,
                pass: process.env.EMAIL_PASS,
            },
        });
    }
    return transporter;
}

async function sendReminderEmail(userEmail, userName, reminderTime, reminderLabel) {
    try {
        const transporter = getTransporter();
        const info = await transporter.sendMail({
            from: `"ReadFlix" <${process.env.EMAIL_USER}>`,
            to: userEmail,
            subject: `📚 Нагадування: час читати!`,
            html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2>Привіт, ${userName}!</h2>
          <p>Це ваше нагадування <strong>${reminderLabel}</strong>.</p>
          <p>Запланований час: <strong>${reminderTime}</strong>.</p>
          <p>Не забудьте присвятити час читанню сьогодні! 📖</p>
          <hr />
          <p style="font-size: 12px; color: gray;">Ви отримали цей лист, бо налаштували нагадування в ReadFlix.</p>
        </div>
      `,
        });
        console.log(`Email надіслано користувачу ${userEmail}: ${info.messageId}`);
        return true;
    } catch (error) {
        console.error('Помилка відправки email:', error);
        return false;
    }
}

module.exports = { sendReminderEmail };