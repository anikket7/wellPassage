import nodemailer from 'nodemailer';
import env from '../config/env.js';
import logger from '../config/logger.js';
import {
  verifyEmailTemplate,
  resetPasswordTemplate,
  welcomeTemplate,
} from '../data/emailTemplates.js';

let transporter = null;
const testOutbox = [];

function getTransporter() {
  if (transporter) return transporter;
  if (env.SMTP_HOST) {
    transporter = nodemailer.createTransport({
      host: env.SMTP_HOST,
      port: env.SMTP_PORT,
      secure: env.SMTP_PORT === 465,
      auth: env.SMTP_USER
        ? {
            user: env.SMTP_USER,
            pass: env.SMTP_PASS,
          }
        : undefined,
    });
  } else {
    transporter = nodemailer.createTransport({ jsonTransport: true });
  }
  return transporter;
}

export async function sendMail({ to, subject, html, text, meta = {} }) {
  const mail = {
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  };

  if (env.NODE_ENV === 'test') {
    testOutbox.push({ ...mail, meta, sentAt: new Date() });
  }

  try {
    const info = await getTransporter().sendMail(mail);
    if (!env.SMTP_HOST && env.NODE_ENV !== 'test') {
      logger.info({ to, subject, ...meta }, 'Dev email generated (SMTP_HOST not configured)');
    }
    return info;
  } catch (err) {
    logger.error({ err: err.message, to, subject }, 'Email delivery failed');
    return null;
  }
}

export async function sendVerificationEmail({ to, name, token }) {
  const verifyUrl = `${env.CLIENT_URL}/verify-email?token=${encodeURIComponent(token)}`;
  const tpl = verifyEmailTemplate({ name, verifyUrl });
  return sendMail({ to, ...tpl, meta: { type: 'verify_email', token, verifyUrl } });
}

export async function sendPasswordResetEmail({ to, name, token }) {
  const resetUrl = `${env.CLIENT_URL}/reset-password?token=${encodeURIComponent(token)}`;
  const tpl = resetPasswordTemplate({ name, resetUrl });
  return sendMail({ to, ...tpl, meta: { type: 'reset_password', token, resetUrl } });
}

export async function sendWelcomeEmail({ to, name, role }) {
  const tpl = welcomeTemplate({ name, role });
  return sendMail({ to, ...tpl, meta: { type: 'welcome', role } });
}

export function getTestOutbox() {
  return testOutbox;
}

export function clearTestOutbox() {
  testOutbox.length = 0;
}
