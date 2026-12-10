import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../app.js';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import { chunkText } from '../services/chunking.service.js';
import * as notificationService from '../services/notification.service.js';

const app = createApp();
const VALID_PDF = Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF');

async function seedActors() {
  const adminHash = await bcrypt.hash('AdminPass123', 12);
  await User.create({
    name: 'Admin',
    email: 'adm2@example.com',
    passwordHash: adminHash,
    role: 'admin',
    emailVerified: true,
  });
  const admLogin = await request(app).post('/api/auth/login').send({
    email: 'adm2@example.com',
    password: 'AdminPass123',
  });

  const docReg = await request(app).post('/api/auth/register').send({
    name: 'Dr. Arjun Singh',
    email: 'arjun.doc@example.com',
    password: 'Password123',
    role: 'doctor',
  });
  const docId = docReg.body.data.user._id;
  await User.updateOne({ _id: docId }, { emailVerified: true });
  await DoctorProfile.updateOne(
    { user: docId },
    {
      verificationStatus: 'approved',
      specialization: 'Neurology',
      consultationFee: 750,
      languages: ['English', 'Punjabi'],
    }
  );
  const docLogin = await request(app).post('/api/auth/login').send({
    email: 'arjun.doc@example.com',
    password: 'Password123',
  });

  const patReg = await request(app).post('/api/auth/register').send({
    name: 'Simran Kaur',
    email: 'simran.pat@example.com',
    password: 'Password123',
    role: 'patient',
  });
  const patId = patReg.body.data.user._id;
  await User.updateOne({ _id: patId }, { emailVerified: true });
  const patLogin = await request(app).post('/api/auth/login').send({
    email: 'simran.pat@example.com',
    password: 'Password123',
  });

  return {
    adminToken: admLogin.body.data.accessToken,
    doctor: { id: docId, token: docLogin.body.data.accessToken },
    patient: { id: patId, token: patLogin.body.data.accessToken },
  };
}

describe('Phase 9: Comprehensive Service Coverage', () => {
  test('chunkText splits long multi-page text with overlap', () => {
    const longPage = Array(40).fill('HbA1c 8.1 percent Metformin 500mg daily.').join(' ');
    const twoPages = `${longPage}\fShort page two content.`;
    const chunks = chunkText(twoPages, { chunkSize: 300, overlap: 50 });
    expect(chunks.length).toBeGreaterThan(3);
    expect(chunks.some((c) => c.page === 2)).toBe(true);
    expect(chunkText('')).toEqual([]);
  });

  test('Doctor profile, availability, time-off, search filters, and dashboard', async () => {
    const { doctor, patient } = await seedActors();

    const myProf = await request(app)
      .get('/api/doctors/me/profile')
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(myProf.status).toBe(200);

    const updProf = await request(app)
      .put('/api/doctors/me/profile')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({
        name: 'Dr. Arjun Singh MD',
        bio: 'Senior Neurologist',
        experienceYears: 10,
        consultationFee: 700,
      });
    expect(updProf.status).toBe(200);

    const availRes = await request(app)
      .put('/api/doctors/me/availability')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({
        availability: [{ dayOfWeek: 1, startTime: '09:00', endTime: '12:00', slotMinutes: 30 }],
      });
    expect(availRes.status).toBe(200);

    const offRes = await request(app)
      .post('/api/doctors/me/time-off')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({
        from: new Date(Date.now() + 86400000).toISOString(),
        to: new Date(Date.now() + 2 * 86400000).toISOString(),
        reason: 'Conference',
      });
    expect(offRes.status).toBe(201);
    const offId = offRes.body.data.profile.timeOff[0]._id;

    const delOff = await request(app)
      .delete(`/api/doctors/me/time-off/${offId}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(delOff.status).toBe(200);

    const searchRes = await request(app).get(
      '/api/doctors?specialization=Neurology&language=Punjabi&maxFee=800&q=Arjun&sort=fee_asc'
    );
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.data.doctors.length).toBe(1);

    const pubRes = await request(app).get(`/api/doctors/${doctor.id}`);
    expect(pubRes.status).toBe(200);

    const revRes = await request(app).get(`/api/doctors/${doctor.id}/reviews`);
    expect(revRes.status).toBe(200);

    const dashRes = await request(app)
      .get('/api/doctors/me/dashboard')
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(dashRes.status).toBe(200);

    // Patient profile & family member update/delete
    const profGet = await request(app)
      .get('/api/patients/me/profile')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(profGet.status).toBe(200);

    await request(app)
      .put('/api/patients/me/profile')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ bloodGroup: 'O+', allergies: ['Dust'] });

    const famAdd = await request(app)
      .post('/api/patients/me/family-members')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ name: 'Mother', relation: 'Mother', gender: 'female' });
    const memberId = famAdd.body.data.familyMembers[0]._id;

    await request(app)
      .put(`/api/patients/me/family-members/${memberId}`)
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ name: 'Bibi Ji', relation: 'Mother', gender: 'female' });

    const famDel = await request(app)
      .delete(`/api/patients/me/family-members/${memberId}`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(famDel.body.data.familyMembers.length).toBe(0);
  });

  test('Record filters, file download, status, update, reprocess, appointment reschedule/no-show, notifications & admin CRUD', async () => {
    const { adminToken, doctor, patient } = await seedActors();

    // Records CRUD + file fetch + status + reprocess
    const up = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${patient.token}`)
      .field('type', 'lab_report')
      .field('title', 'Thyroid Panel')
      .field('tags', 'thyroid,tsh')
      .attach('files', VALID_PDF, { filename: 'thyroid.pdf', contentType: 'application/pdf' });
    const recId = up.body.data.records[0]._id;

    const listRes = await request(app)
      .get('/api/records?type=lab_report&q=Thyroid&tag=thyroid')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(listRes.body.data.records.length).toBe(1);

    const fileRes = await request(app)
      .get(`/api/records/${recId}/file`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(fileRes.status).toBe(200);

    const statusRes = await request(app)
      .get(`/api/records/${recId}/status`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(statusRes.status).toBe(200);

    const patchRes = await request(app)
      .patch(`/api/records/${recId}`)
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ title: 'Thyroid Panel Updated', tags: ['tsh'] });
    expect(patchRes.status).toBe(200);

    const reprocessRes = await request(app)
      .post(`/api/records/${recId}/reprocess`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(reprocessRes.status).toBe(200);

    // Appointment list, getById, reschedule, no-show
    await DoctorProfile.updateOne({ user: doctor.id }, { consultationFee: 0 });
    const book = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({
        doctorId: doctor.id,
        slotStart: new Date(Date.now() + 36 * 3600 * 1000).toISOString(),
        reason: 'Migraine headaches',
      });
    const apptId = book.body.data.appointment._id;

    await request(app)
      .patch(`/api/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${doctor.token}`);

    await request(app)
      .patch(`/api/appointments/${apptId}/reschedule`)
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ slotStart: new Date(Date.now() + 48 * 3600 * 1000).toISOString() });

    const listAppts = await request(app)
      .get('/api/appointments?tab=upcoming')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(listAppts.body.data.appointments.length).toBe(1);

    const getAppt = await request(app)
      .get(`/api/appointments/${apptId}`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(getAppt.status).toBe(200);

    const noShow = await request(app)
      .patch(`/api/appointments/${apptId}/no-show`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(noShow.status).toBe(200);

    // Notifications endpoints
    await notificationService.createNotification({
      userId: patient.id,
      type: 'test',
      title: 'Test Notif',
      body: 'Body',
    });
    const notifs = await request(app)
      .get('/api/notifications')
      .set('Authorization', `Bearer ${patient.token}`);
    expect(notifs.body.data.unreadCount).toBeGreaterThan(0);

    const firstId = notifs.body.data.notifications[0]._id;
    await request(app)
      .patch(`/api/notifications/${firstId}/read`)
      .set('Authorization', `Bearer ${patient.token}`);
    await request(app)
      .patch('/api/notifications/read-all')
      .set('Authorization', `Bearer ${patient.token}`);

    // Admin users, appointments, FAQ CRUD, contact inbox
    const usersRes = await request(app)
      .get('/api/admin/users?role=patient')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersRes.status).toBe(200);

    await request(app)
      .patch(`/api/admin/users/${patient.id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ isActive: false });

    const apptsAdmin = await request(app)
      .get('/api/admin/appointments')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(apptsAdmin.status).toBe(200);

    const faqCreate = await request(app)
      .post('/api/admin/faqs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ question: 'Test Q?', answer: 'Test A.', lang: 'en', order: 1 });
    const faqId = faqCreate.body.data.faq._id;
    await request(app)
      .put(`/api/admin/faqs/${faqId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ question: 'Updated Q?', answer: 'Updated A.', lang: 'en', order: 2 });
    await request(app)
      .delete(`/api/admin/faqs/${faqId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    await request(app).post('/api/public/contact').send({
      name: 'Visitor',
      email: 'v@example.com',
      subject: 'Query',
      message: 'Need info on specialist onboarding.',
    });
    const msgs = await request(app)
      .get('/api/admin/contact-messages')
      .set('Authorization', `Bearer ${adminToken}`);
    const msgId = msgs.body.data.messages[0]._id;
    await request(app)
      .patch(`/api/admin/contact-messages/${msgId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'resolved' });
  });
});
