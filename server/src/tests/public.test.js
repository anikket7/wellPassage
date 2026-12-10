import request from 'supertest';
import { createApp } from '../app.js';
import ContactMessage from '../models/ContactMessage.js';

const app = createApp();

describe('Phase 2: Public API', () => {
  test('GET /api/public/specializations returns 16 specializations', async () => {
    const res = await request(app).get('/api/public/specializations');
    expect(res.status).toBe(200);
    expect(res.body.data.specializations.length).toBeGreaterThanOrEqual(16);
  });

  test('GET /api/public/faqs and /stats return data', async () => {
    const faqsRes = await request(app).get('/api/public/faqs');
    expect(faqsRes.status).toBe(200);
    expect(faqsRes.body.data.faqs.length).toBeGreaterThan(0);

    const statsRes = await request(app).get('/api/public/stats');
    expect(statsRes.status).toBe(200);
    expect(statsRes.body.data).toHaveProperty('verifiedDoctors');
    expect(statsRes.body.data).toHaveProperty('specializations');
  });

  test('POST /api/public/contact validates and stores ContactMessage', async () => {
    const badRes = await request(app).post('/api/public/contact').send({
      name: 'A',
      email: 'not-email',
      subject: 'Hi',
      message: 'short',
    });
    expect(badRes.status).toBe(400);

    const okRes = await request(app).post('/api/public/contact').send({
      name: 'Rohan Verma',
      email: 'rohan@example.com',
      subject: 'Clinic onboarding question',
      message: 'Can our diagnostic center partner with WellPassage for Tier-3 patients?',
    });
    expect(okRes.status).toBe(201);

    const saved = await ContactMessage.findOne({ email: 'rohan@example.com' });
    expect(saved).toBeTruthy();
    expect(saved.status).toBe('new');
  });
});
