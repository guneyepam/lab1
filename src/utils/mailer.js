const nodemailer = require("nodemailer");
const { env } = require("../config/env");

function hasSmtpConfig() {
  return Boolean(env.smtpHost && env.smtpUser && env.smtpPass);
}

function createTransporter() {
  if (!hasSmtpConfig()) {
    return null;
  }

  return nodemailer.createTransport({
    host: env.smtpHost,
    port: env.smtpPort,
    secure: env.smtpSecure,
    auth: {
      user: env.smtpUser,
      pass: env.smtpPass,
    },
  });
}

async function sendMail({ to, subject, text, html }) {
  const transporter = createTransporter();

  if (!transporter) {
    console.log("[MAIL MOCK]", { to, subject, text, html });
    return;
  }

  await transporter.sendMail({
    from: env.mailFrom,
    to,
    subject,
    text,
    html,
  });
}

module.exports = { sendMail };
