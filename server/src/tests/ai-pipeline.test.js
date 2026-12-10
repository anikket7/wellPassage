import request from 'supertest';
import PDFDocument from 'pdfkit';
import { createApp } from '../app.js';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Summary from '../models/Summary.js';
import { deidentifyText } from '../services/deidentify.service.js';
import {
  validateSummaryContent,
  generateSummaryForAppointment,
} from '../services/summary.service.js';
import { processRecordIngestion } from '../workers/ingestion.worker.js';
import { setLlmAdapter } from '../services/llm.service.js';

const app = createApp();

function createTestPdf(lines) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument();
    const bufs = [];
    doc.on('data', (d) => bufs.push(d));
    doc.on('end', () => resolve(Buffer.concat(bufs)));
    doc.on('error', reject);
    lines.forEach((l) => doc.fontSize(12).text(l));
    doc.end();
  });
}

describe('Phase 5: AI RAG Pipeline, De-identification, Validation & Consent', () => {
  afterEach(() => {
    setLlmAdapter(null);
  });

  test('De-identification strips PII while keeping clinical facts intact', () => {
    const raw =
      'Patient Name: Aarav Sharma\nEmail: aarav@example.com\nPhone: +91 9876543210\nAadhaar: 1234 5678 9012\nAddress: 42 MG Road, PIN 495001\nDiagnosis: Type 2 Diabetes. Metformin 500mg BD. HbA1c: 8.4%';
    const safe = deidentifyText(raw, { patientName: 'Aarav Sharma', patientId: 'pat_999' });

    expect(safe).not.toContain('Aarav');
    expect(safe).not.toContain('aarav@example.com');
    expect(safe).not.toContain('9876543210');
    expect(safe).not.toContain('1234 5678 9012');
    expect(safe).toContain('Type 2 Diabetes');
    expect(safe).toContain('Metformin 500mg BD');
    expect(safe).toContain('8.4%');
  });

  test('Post-generation validation drops unverified meds/labs and invalid source IDs', () => {
    const retrievedChunks = [
      {
        _id: 'chunk-1',
        text: 'Patient takes Metformin 500mg BD. HbA1c: 8.4 % (HIGH).',
      },
    ];

    const result = validateSummaryContent({
      rawContent: {
        chiefComplaint: { text: 'LLM invented complaint', sources: ['chunk-1', 'fake-chunk'] },
        pastHistory: [{ text: 'Diabetes', date: '2026-08-01', sources: ['fake-only'] }],
        currentMedications: [
          { name: 'Metformin', dose: '500mg', frequency: 'BD', sources: ['chunk-1'] },
          { name: 'HallucinatedDrug', dose: '10mg', frequency: 'OD', sources: ['chunk-1'] },
        ],
        abnormalFindings: [
          {
            test: 'HbA1c',
            value: '8.4',
            unit: '%',
            flag: 'high',
            date: '2026-08-01',
            sources: ['chunk-1'],
          },
          {
            test: 'Potassium',
            value: '9.9',
            unit: 'mEq/L',
            flag: 'high',
            date: '2026-08-01',
            sources: ['chunk-1'],
          },
        ],
        timeline: [
          { date: '2026-09-01', event: 'Later visit', sources: ['chunk-1'] },
          { date: '2026-08-01', event: 'Earlier lab', sources: ['chunk-1'] },
        ],
        allergies: [],
        conflicts: [],
        missingInfo: [],
      },
      retrievedChunks,
      appointmentReason: 'High blood sugar follow-up',
    });

    expect(result.content.chiefComplaint.text).toBe('High blood sugar follow-up');
    expect(result.content.pastHistory.length).toBe(0);
    expect(result.content.currentMedications.map((m) => m.name)).toEqual(['Metformin']);
    expect(result.content.abnormalFindings.map((f) => f.test)).toEqual(['HbA1c']);
    expect(result.content.timeline[0].date).toBe('2026-08-01');
    expect(result.validationReport.droppedItems.length).toBe(3);
  });

  test('End-to-end ingestion -> consented brief -> Q&A -> revocation -> LLM outage fallback', async () => {
    // Setup patient & approved doctor
    const patReg = await request(app).post('/api/auth/register').send({
      name: 'Rajesh Kumar',
      email: 'rajesh@example.com',
      password: 'Password123',
      role: 'patient',
    });
    const patientId = patReg.body.data.user._id;
    await User.updateOne({ _id: patientId }, { emailVerified: true });
    const patLogin = await request(app).post('/api/auth/login').send({
      email: 'rajesh@example.com',
      password: 'Password123',
    });
    const patToken = patLogin.body.data.accessToken;

    const docReg = await request(app).post('/api/auth/register').send({
      name: 'Dr. Meera',
      email: 'meera@example.com',
      password: 'Password123',
      role: 'doctor',
    });
    const doctorId = docReg.body.data.user._id;
    await User.updateOne({ _id: doctorId }, { emailVerified: true });
    await DoctorProfile.updateOne(
      { user: doctorId },
      { verificationStatus: 'approved', specialization: 'Endocrinology', consultationFee: 0 }
    );
    const docLogin = await request(app).post('/api/auth/login').send({
      email: 'meera@example.com',
      password: 'Password123',
    });
    const docToken = docLogin.body.data.accessToken;

    // Upload synthetic PDF and run ingestion worker
    const pdfBuf = await createTestPdf([
      'Document Date: 2026-08-14',
      'Diagnoses: Type 2 Diabetes',
      'Medications: Metformin 500mg BD',
      'HbA1c: 8.4 % (HIGH)',
    ]);

    const uploadRes = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${patToken}`)
      .field('type', 'lab_report')
      .field('title', 'HbA1c Lab')
      .attach('files', pdfBuf, { filename: 'hba1c.pdf', contentType: 'application/pdf' });
    expect(uploadRes.status).toBe(201);
    const recordId = uploadRes.body.data.records[0]._id;

    const processed = await processRecordIngestion(recordId);
    expect(processed.processingStatus).toBe('processed');
    expect(processed.extractedData.medications.length).toBeGreaterThan(0);

    // Book free appointment with consent
    const slotStart = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patToken}`)
      .send({
        doctorId,
        slotStart,
        reason: 'Follow-up for high HbA1c',
        shareScope: 'all',
      });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    await request(app)
      .patch(`/api/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${docToken}`);

    // Generate & fetch brief
    await generateSummaryForAppointment({ appointmentId: apptId, doctorId });
    const briefRes = await request(app)
      .get(`/api/summaries/appointment/${apptId}`)
      .set('Authorization', `Bearer ${docToken}`);
    expect(briefRes.status).toBe(200);
    expect(briefRes.body.data.summary.status).toBe('ready');
    expect(briefRes.body.data.summary.content.abnormalFindings.length).toBeGreaterThan(0);

    // Export PDF
    const pdfRes = await request(app)
      .get(`/api/summaries/appointment/${apptId}/export`)
      .set('Authorization', `Bearer ${docToken}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Doctor Q&A with cited answer
    const qaRes = await request(app)
      .post(`/api/summaries/patient/${patientId}/ask`)
      .set('Authorization', `Bearer ${docToken}`)
      .send({ question: 'What is the patient HbA1c and Metformin dose?' });
    expect(qaRes.status).toBe(200);
    expect(qaRes.body.data.answer).toContain('AI-assisted summary');
    expect(qaRes.body.data.sources.length).toBeGreaterThan(0);

    // Revoke consent -> doctor gets 403 on brief & Q&A immediately
    const consentsRes = await request(app)
      .get('/api/consents')
      .set('Authorization', `Bearer ${patToken}`);
    const consentId = consentsRes.body.data.consents[0]._id;
    await request(app)
      .delete(`/api/consents/${consentId}`)
      .set('Authorization', `Bearer ${patToken}`);

    const revokedBrief = await request(app)
      .get(`/api/summaries/appointment/${apptId}`)
      .set('Authorization', `Bearer ${docToken}`);
    expect(revokedBrief.status).toBe(403);

    const revokedQa = await request(app)
      .post(`/api/summaries/patient/${patientId}/ask`)
      .set('Authorization', `Bearer ${docToken}`)
      .send({ question: 'What is HbA1c?' });
    expect(revokedQa.status).toBe(403);

    // Simulate LLM outage during summary regeneration -> marks failed cleanly, never crashes
    await request(app)
      .post('/api/consents')
      .set('Authorization', `Bearer ${patToken}`)
      .send({ doctorId, scope: 'all' });

    setLlmAdapter({
      generateJSON: async () => {
        throw new Error('Upstream Gemini 503 unavailable');
      },
    });
    const failedRes = await request(app)
      .post(`/api/summaries/appointment/${apptId}/regenerate`)
      .set('Authorization', `Bearer ${docToken}`);
    expect(failedRes.status).toBe(200);
    expect(failedRes.body.data.summary.status).toBe('failed');
    const dbSummary = await Summary.findOne({ appointment: apptId });
    expect(dbSummary.status).toBe('failed');
    expect(await MedicalRecord.countDocuments({ _id: recordId })).toBe(1);
  });
});
