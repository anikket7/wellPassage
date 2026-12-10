import request from 'supertest';
import { createApp } from '../app.js';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Chunk from '../models/Chunk.js';

const app = createApp();

const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');
const VALID_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);
const FAKE_PDF = Buffer.from('Not actually a PDF executable payload');

async function createVerifiedUser({ name, email, role = 'patient', approvedDoctor = false }) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'Password123',
    role,
  });
  await User.updateOne({ email }, { emailVerified: true });
  if (role === 'doctor' && approvedDoctor) {
    await DoctorProfile.updateOne(
      { user: res.body.data.user._id },
      { verificationStatus: 'approved', specialization: 'Cardiology' }
    );
  }
  const login = await request(app).post('/api/auth/login').send({
    email,
    password: 'Password123',
  });
  return { user: login.body.data.user, token: login.body.data.accessToken };
}

describe('Phase 3: Patient Records, Ownership, Upload Validation, Vitals & Consent', () => {
  test('Upload validates email verification and magic bytes, and delete removes chunks', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Unverified Patient',
      email: 'unver@example.com',
      password: 'Password123',
    });

    // Unverified patient cannot upload
    const unverifiedRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${reg.body.data.accessToken}`)
      .attach('files', VALID_PDF, { filename: 'lab.pdf', contentType: 'application/pdf' });
    expect(unverifiedRes.status).toBe(403);

    await User.updateOne({ email: 'unver@example.com' }, { emailVerified: true });
    const login = await request(app).post('/api/auth/login').send({
      email: 'unver@example.com',
      password: 'Password123',
    });
    const token = login.body.data.accessToken;

    // Spoofed magic bytes rejected
    const fakeRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${token}`)
      .attach('files', FAKE_PDF, { filename: 'spoof.pdf', contentType: 'application/pdf' });
    expect(fakeRes.status).toBe(400);

    // Valid PDF + PNG upload
    const okRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${token}`)
      .field('type', 'lab_report')
      .field('title', 'Lipid Profile')
      .attach('files', VALID_PDF, { filename: 'lipid.pdf', contentType: 'application/pdf' })
      .attach('files', VALID_PNG, { filename: 'scan.png', contentType: 'image/png' });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.records.length).toBe(2);

    const recordId = okRes.body.data.records[0]._id;
    await Chunk.create({
      patient: login.body.data.user._id,
      record: recordId,
      docType: 'lab_report',
      text: 'Total Cholesterol 240 mg/dL',
      embedding: [0.1, 0.2],
    });

    // Delete removes record and chunks
    const delRes = await request(app)
      .delete(`/api/records/${recordId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delRes.status).toBe(200);
    expect(await Chunk.countDocuments({ record: recordId })).toBe(0);
    expect(await MedicalRecord.findById(recordId)).toBeNull();
  });

  test('Patient ownership isolation and consent enforcement with instant revocation', async () => {
    const patientA = await createVerifiedUser({ name: 'Patient A', email: 'pa@example.com' });
    const patientB = await createVerifiedUser({ name: 'Patient B', email: 'pb@example.com' });
    const doctor = await createVerifiedUser({
      name: 'Dr. Rao',
      email: 'rao@example.com',
      role: 'doctor',
      approvedDoctor: true,
    });

    const uploadRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${patientA.token}`)
      .field('type', 'prescription')
      .field('title', 'Cardiology Rx')
      .attach('files', VALID_PDF, { filename: 'rx.pdf', contentType: 'application/pdf' });
    const recId = uploadRes.body.data.records[0]._id;

    // Populate extractedData and verify timeline
    await MedicalRecord.findByIdAndUpdate(recId, {
      processingStatus: 'processed',
      extractedData: {
        documentDate: '2026-01-10',
        providerName: 'District Hospital',
        medications: [{ name: 'Aspirin', dose: '75mg', frequency: 'OD', duration: '30d' }],
      },
    });

    const timelineRes = await request(app)
      .get('/api/records/timeline')
      .set('Authorization', `Bearer ${patientA.token}`);
    expect(timelineRes.status).toBe(200);
    expect(timelineRes.body.data.events[0].highlights[0]).toContain('Aspirin');

    // Patient B cannot read Patient A record
    const crossRead = await request(app)
      .get(`/api/records/${recId}`)
      .set('Authorization', `Bearer ${patientB.token}`);
    expect(crossRead.status).toBe(403);

    // Doctor without consent gets 403
    const noConsentDoc = await request(app)
      .get(`/api/records/patient/${patientA.user._id}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(noConsentDoc.status).toBe(403);

    // Grant scoped consent
    const consentRes = await request(app)
      .post('/api/consents')
      .set('Authorization', `Bearer ${patientA.token}`)
      .send({
        doctorId: doctor.user._id,
        scope: 'records',
        recordIds: [recId],
      });
    expect(consentRes.status).toBe(201);
    const consentId = consentRes.body.data.consent._id;

    const withConsentDoc = await request(app)
      .get(`/api/records/patient/${patientA.user._id}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(withConsentDoc.status).toBe(200);
    expect(withConsentDoc.body.data.records.length).toBe(1);

    // Revoke consent -> immediate 403
    const revokeRes = await request(app)
      .delete(`/api/consents/${consentId}`)
      .set('Authorization', `Bearer ${patientA.token}`);
    expect(revokeRes.status).toBe(200);

    const afterRevokeDoc = await request(app)
      .get(`/api/records/patient/${patientA.user._id}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(afterRevokeDoc.status).toBe(403);
  });

  test('Patient profile, family members, and vitals tracker CRUD', async () => {
    const patient = await createVerifiedUser({ name: 'Meena', email: 'meena@example.com' });

    const famRes = await request(app)
      .post('/api/patients/me/family-members')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ name: 'Ramesh', relation: 'Father', gender: 'male' });
    expect(famRes.status).toBe(201);
    expect(famRes.body.data.familyMembers.length).toBe(1);

    const vitalRes = await request(app)
      .post('/api/vitals')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ type: 'sugar', value: 142, unit: 'mg/dL', note: 'Post-meal' });
    expect(vitalRes.status).toBe(201);

    const dashRes = await request(app)
      .get('/api/patients/me/dashboard')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.data.latestVitals.length).toBe(1);
  });
});
