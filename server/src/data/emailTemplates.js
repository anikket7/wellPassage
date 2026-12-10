import { APP_NAME } from '../config/env.js';

function wrapLayout({ title, bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f7f8;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="600" cellspacing="0" cellpadding="0" style="max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e2e8f0;">
          <tr>
            <td style="background:#0f766e;padding:24px 32px;color:#ffffff;">
              <h1 style="margin:0;font-size:22px;font-weight:700;">${APP_NAME}</h1>
              <p style="margin:4px 0 0;font-size:13px;opacity:0.9;">Bridging Specialist Care &amp; Structured Medical Records</p>
            </td>
          </tr>
          <tr>
            <td style="padding:28px 32px;font-size:15px;line-height:1.6;">
              ${bodyHtml}
            </td>
          </tr>
          <tr>
            <td style="background:#f8fafc;padding:18px 32px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;">
              This is an automated message from ${APP_NAME}. Never share your password or medical records with unauthorized parties.
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function verifyEmailTemplate({ name, verifyUrl }) {
  return {
    subject: `Verify your ${APP_NAME} email address`,
    html: wrapLayout({
      title: `Verify your ${APP_NAME} email`,
      bodyHtml: `
        <p>Hello ${name},</p>
        <p>Thank you for registering with <strong>${APP_NAME}</strong>. Please verify your email address to unlock appointment booking and medical record uploads.</p>
        <p style="margin:24px 0;">
          <a href="${verifyUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">Verify Email Address</a>
        </p>
        <p style="font-size:13px;color:#475569;">If the button doesn't work, copy and paste this link into your browser:<br/><a href="${verifyUrl}" style="color:#0f766e;">${verifyUrl}</a></p>
        <p style="font-size:13px;color:#64748b;">This link expires in 24 hours.</p>
      `,
    }),
    text: `Hello ${name}, verify your ${APP_NAME} email at: ${verifyUrl}`,
  };
}

export function resetPasswordTemplate({ name, resetUrl }) {
  return {
    subject: `Reset your ${APP_NAME} password`,
    html: wrapLayout({
      title: `Reset your ${APP_NAME} password`,
      bodyHtml: `
        <p>Hello ${name},</p>
        <p>We received a request to reset your ${APP_NAME} account password.</p>
        <p style="margin:24px 0;">
          <a href="${resetUrl}" style="display:inline-block;background:#0f766e;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;">Reset Password</a>
        </p>
        <p style="font-size:13px;color:#475569;">If you did not request this, you can safely ignore this email. This link expires in 1 hour.</p>
        <p style="font-size:13px;color:#64748b;">Link: <a href="${resetUrl}" style="color:#0f766e;">${resetUrl}</a></p>
      `,
    }),
    text: `Hello ${name}, reset your ${APP_NAME} password at: ${resetUrl}`,
  };
}

export function welcomeTemplate({ name, role }) {
  const roleCopy =
    role === 'doctor'
      ? 'Complete your medical license verification in your dashboard to start accepting consultations.'
      : 'You can now upload medical records, manage family profiles, and book video consultations with verified specialists.';
  return {
    subject: `Welcome to ${APP_NAME}!`,
    html: wrapLayout({
      title: `Welcome to ${APP_NAME}`,
      bodyHtml: `
        <p>Hello ${name},</p>
        <p>Your email is verified and your ${APP_NAME} account is ready.</p>
        <p>${roleCopy}</p>
      `,
    }),
    text: `Welcome to ${APP_NAME}, ${name}! ${roleCopy}`,
  };
}
