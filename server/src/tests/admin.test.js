import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import User from '../models/User.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Chunk from '../models/Chunk.js';
import { getTestOutbox } from '../services/email.service.js';

const app = createApp();
const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

async function createAdminAndLogin() {
  const passwordHash = await bcrypt.hash('AdminPass123', 12);
  const admin = await User.create({
    name: 'Admin User',
    email: 'admin@example.com',
    passwordHash,
    role: 'admin',
    emailVerified: true,
  });
  const res = await request(app).post('/api/auth/login').send({
    email: 'admin@example.com',
    password: 'AdminPass123',
  });
  return { admin, token: res.body.data.accessToken };
}

describe('Phase 8: Admin Console, Audit Logs & DPDP Export/Deletion', () => {
  test('Admin verifies pending doctor who then appears in search, and audit logs are append-only', async () => {
    const { token: adminToken } = await createAdminAndLogin();

    const docReg = await request(app).post('/api/auth/register').send({
      name: 'Dr. Neha Verma',
      email: 'neha@example.com',
      password: 'Password123',
      role: 'doctor',
    });
    const docId = docReg.body.data.user._id;

    // Patient cannot access admin endpoints
    const patReg = await request(app).post('/api/auth/register').send({
      name: 'Patient One',
      email: 'p1@example.com',
      password: 'Password123',
    });
    const patToken = patReg.body.data.accessToken;
    const forbiddenAdmin = await request(app)
      .get('/api/admin/doctors')
      .set('Authorization', `Bearer ${patToken}`);
    expect(forbiddenAdmin.status).toBe(403);

    // Before approval, doctor does NOT appear in search
    const beforeSearch = await request(app).get('/api/doctors');
    expect(beforeSearch.body.data.doctors.length).toBe(0);

    // Admin lists pending doctors and approves Dr. Neha
    const queueRes = await request(app)
      .get('/api/admin/doctors?status=pending')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(queueRes.body.data.doctors.length).toBe(1);

    const verifyRes = await request(app)
      .patch(`/api/admin/doctors/${docId}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'approved' });
    expect(verifyRes.status).toBe(200);

    // Doctor now appears in public search & approval email sent
    const afterSearch = await request(app).get('/api/doctors');
    expect(afterSearch.body.data.doctors.length).toBe(1);
    expect(getTestOutbox().some((m) => m.to === 'neha@example.com')).toBe(true);

    // Audit logs show DOCTOR_VERIFIED & CSV export works & no mutation endpoint exists
    const logsRes = await request(app)
      .get('/api/admin/audit-logs?action=DOCTOR_VERIFIED')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.logs.length).toBe(1);

    const actorLogsRes = await request(app)
      .get('/api/admin/audit-logs?actor=admin@example.com')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(actorLogsRes.status).toBe(200);
    expect(actorLogsRes.body.data.logs.length).toBeGreaterThanOrEqual(1);
    expect(actorLogsRes.body.data.logs.every((l) => l.actor?.email === 'admin@example.com')).toBe(
      true
    );

    const csvRes = await request(app)
      .get('/api/admin/audit-logs?format=csv')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.headers['content-type']).toContain('text/csv');

    const mutateAudit = await request(app)
      .delete('/api/admin/audit-logs/123')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(mutateAudit.status).toBe(404);

    // Stats and AI metrics endpoints work
    const statsRes = await request(app)
      .get('/api/admin/stats')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data.kpis.approvedDoctors).toBe(1);

    const aiRes = await request(app)
      .get('/api/admin/ai-metrics')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(aiRes.status).toBe(200);
    expect(aiRes.body.data).toHaveProperty('failureRate');
  });

  test('Patient data export returns JSON bundle and account deletion anonymizes data & removes records', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Kiran Patel',
      email: 'kiran@example.com',
      password: 'Password123',
    });
    const patientId = reg.body.data.user._id;
    await User.updateOne({ _id: patientId }, { emailVerified: true });
    const login = await request(app).post('/api/auth/login').send({
      email: 'kiran@example.com',
      password: 'Password123',
    });
    const token = login.body.data.accessToken;

    const upRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', VALID_PDF, { filename: 'my-doc.pdf', contentType: 'application/pdf' });
    const recId = upRes.body.data.records[0]._id;
    await Chunk.create({ patient: patientId, record: recId, text: 'Sample', embedding: [0.1] });

    const expRes = await request(app)
      .get('/api/patients/me/export')
      .set('Authorization', `Bearer ${token}`);
    expect(expRes.status).toBe(200);
    const exported = JSON.parse(expRes.text);
    expect(exported.user.email).toBe('kiran@example.com');
    expect(exported.records.length).toBe(1);

    const delRes = await request(app)
      .delete('/api/patients/me/account')
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);

    const anonymized = await User.findById(patientId);
    expect(anonymized.name).toBe('Deleted User');
    expect(anonymized.isActive).toBe(false);
    expect(await MedicalRecord.countDocuments({ patient: patientId })).toBe(0);
    expect(await Chunk.countDocuments({ patient: patientId })).toBe(0);
  });
});
