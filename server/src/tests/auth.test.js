import request from 'supertest';
import express from 'express';
import { createApp } from '../app.js';
import { getTestOutbox } from '../services/email.service.js';
import AuditLog from '../models/AuditLog.js';
import User from '../models/User.js';
import { authenticate, requireVerifiedEmail } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import { errorHandler } from '../middlewares/error.middleware.js';

const app = createApp();

// Mount a tiny RBAC probe app to verify middleware enforcement cleanly
const rbacApp = express();
rbacApp.get('/patient-only', authenticate, requireRole('patient'), (_req, res) => {
  res.json({ ok: true });
});
rbacApp.get('/admin-only', authenticate, requireRole('admin'), (_req, res) => {
  res.json({ ok: true });
});
rbacApp.get('/verified-only', authenticate, requireVerifiedEmail, (_req, res) => {
  res.json({ ok: true });
});
rbacApp.use(errorHandler);

describe('Phase 1: Health, Auth Cycle & RBAC', () => {
  test('GET /health and /ready return ok', async () => {
    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.success).toBe(true);
    expect(healthRes.headers['x-request-id']).toBeTruthy();

    const readyRes = await request(app).get('/ready');
    expect(readyRes.status).toBe(200);
    expect(readyRes.body.db).toBe('connected');
    expect(readyRes.body.redis).toBe('ready');
  });

  test('Full auth lifecycle: register -> verify -> login -> refresh rotation -> change password -> reset password -> logout', async () => {
    // 1. Register patient
    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Sharma',
      email: 'aarav@example.com',
      password: 'Password123',
      role: 'patient',
    });

    expect(regRes.status).toBe(201);
    expect(regRes.body.success).toBe(true);
    expect(regRes.body.data.user.email).toBe('aarav@example.com');
    expect(regRes.body.data.user.emailVerified).toBe(false);
    expect(regRes.body.data.user.passwordHash).toBeUndefined();
    expect(regRes.body.data.accessToken).toBeTruthy();

    const setCookies = regRes.headers['set-cookie'];
    expect(setCookies).toBeDefined();
    expect(setCookies[0]).toContain('sehatsetu_rt=');
    expect(setCookies[0]).toContain('HttpOnly');

    // 2. Verification email sent
    const outbox = getTestOutbox();
    expect(outbox.length).toBe(1);
    const verifyToken = outbox[0].meta.token;
    expect(verifyToken).toBeTruthy();

    // 3. Verify email
    const verifyRes = await request(app)
      .post('/api/auth/verify-email')
      .send({ token: verifyToken });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.user.emailVerified).toBe(true);

    // 4. Duplicate registration rejected
    const dupRes = await request(app).post('/api/auth/register').send({
      name: 'Aarav Duplicate',
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(dupRes.status).toBe(409);

    // 5. Wrong password rejected + audit logged
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);
    const failedAudit = await AuditLog.findOne({ action: 'AUTH_LOGIN_FAILED' });
    expect(failedAudit).toBeTruthy();

    // 6. Valid login
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'Password123',
    });
    expect(loginRes.status).toBe(200);
    const accessToken = loginRes.body.data.accessToken;
    const loginCookie = loginRes.headers['set-cookie'][0];

    // 7. GET /me
    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${accessToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.user.email).toBe('aarav@example.com');

    // 8. Refresh token rotation
    const refreshRes = await request(app).post('/api/auth/refresh').set('Cookie', loginCookie);
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.accessToken).toBeTruthy();
    const rotatedCookie = refreshRes.headers['set-cookie'][0];
    expect(rotatedCookie).not.toBe(loginCookie);

    // Reusing old refresh token must fail
    const reuseRes = await request(app).post('/api/auth/refresh').set('Cookie', loginCookie);
    expect(reuseRes.status).toBe(401);

    // 9. Change password
    const changeRes = await request(app)
      .put('/api/auth/change-password')
      .set('Authorization', `Bearer ${refreshRes.body.data.accessToken}`)
      .send({
        currentPassword: 'Password123',
        newPassword: 'NewPassword456',
      });
    expect(changeRes.status).toBe(200);

    // 10. Forgot + Reset password
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'aarav@example.com' });
    expect(forgotRes.status).toBe(200);
    const resetMail = getTestOutbox().find((m) => m.meta?.type === 'reset_password');
    expect(resetMail).toBeTruthy();

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: resetMail.meta.token,
      newPassword: 'ResetPassword789',
    });
    expect(resetRes.status).toBe(200);

    const newLoginRes = await request(app).post('/api/auth/login').send({
      email: 'aarav@example.com',
      password: 'ResetPassword789',
    });
    expect(newLoginRes.status).toBe(200);

    // 11. Logout revokes refresh session
    const logoutRes = await request(app).post('/api/auth/logout').set('Cookie', rotatedCookie);
    expect(logoutRes.status).toBe(200);

    const afterLogoutRefresh = await request(app)
      .post('/api/auth/refresh')
      .set('Cookie', rotatedCookie);
    expect(afterLogoutRefresh.status).toBe(401);
  });

  test('Cannot self-register as admin and validation rejects weak passwords', async () => {
    const adminAttempt = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'admin@example.com',
      password: 'Password123',
      role: 'admin',
    });
    expect(adminAttempt.status).toBe(400);

    const weakPwd = await request(app).post('/api/auth/register').send({
      name: 'Weak User',
      email: 'weak@example.com',
      password: 'onlyletters',
    });
    expect(weakPwd.status).toBe(400);
  });

  test('RBAC and email verification guards return 401 and 403 properly', async () => {
    const unauth = await request(rbacApp).get('/patient-only');
    expect(unauth.status).toBe(401);

    const regRes = await request(app).post('/api/auth/register').send({
      name: 'Dr. Priya Nair',
      email: 'priya@example.com',
      password: 'Password123',
      role: 'doctor',
    });
    const doctorToken = regRes.body.data.accessToken;

    const unverifiedRes = await request(rbacApp)
      .get('/verified-only')
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(unverifiedRes.status).toBe(403);

    const wrongRoleRes = await request(rbacApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(wrongRoleRes.status).toBe(403);

    await User.updateOne({ email: 'priya@example.com' }, { emailVerified: true });
    const verifiedRes = await request(rbacApp)
      .get('/verified-only')
      .set('Authorization', `Bearer ${doctorToken}`);
    expect(verifiedRes.status).toBe(200);
  });
});
