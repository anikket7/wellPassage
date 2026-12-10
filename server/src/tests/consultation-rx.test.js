import request from 'supertest';
import { createApp } from '../app.js';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Appointment from '../models/Appointment.js';

const app = createApp();

async function setup() {
  const docReg = await request(app).post('/api/auth/register').send({
    name: 'Dr. Kavita',
    email: 'kavita@example.com',
    password: 'Password123',
    role: 'doctor',
  });
  const docId = docReg.body.data.user._id;
  await User.updateOne({ _id: docId }, { emailVerified: true });
  await DoctorProfile.updateOne(
    { user: docId },
    { verificationStatus: 'approved', specialization: 'General Medicine', consultationFee: 0 }
  );
  const docLogin = await request(app).post('/api/auth/login').send({
    email: 'kavita@example.com',
    password: 'Password123',
  });

  const patReg = await request(app).post('/api/auth/register').send({
    name: 'Mohan',
    email: 'mohan@example.com',
    password: 'Password123',
  });
  const patId = patReg.body.data.user._id;
  await User.updateOne({ _id: patId }, { emailVerified: true });
  const patLogin = await request(app).post('/api/auth/login').send({
    email: 'mohan@example.com',
    password: 'Password123',
  });

  const otherReg = await request(app).post('/api/auth/register').send({
    name: 'Intruder',
    email: 'intruder@example.com',
    password: 'Password123',
  });
  await User.updateOne({ _id: otherReg.body.data.user._id }, { emailVerified: true });
  const otherLogin = await request(app).post('/api/auth/login').send({
    email: 'intruder@example.com',
    password: 'Password123',
  });

  return {
    doctor: { id: docId, token: docLogin.body.data.accessToken },
    patient: { id: patId, token: patLogin.body.data.accessToken },
    other: { token: otherLogin.body.data.accessToken },
  };
}

describe('Phase 6: Consultation Room, Prescriptions PDF, Follow-up & Reviews', () => {
  test('Room time-window and participant checks, prescription PDF, follow-up link, and review aggregation', async () => {
    const { doctor, patient, other } = await setup();

    // Create appointment far in future (outside room window)
    const farStart = new Date(Date.now() + 72 * 60 * 60 * 1000);
    const farEnd = new Date(farStart.getTime() + 30 * 60 * 1000);
    const appt = await Appointment.create({
      patient: patient.id,
      doctor: doctor.id,
      slotStart: farStart,
      slotEnd: farEnd,
      reason: 'Fever and fatigue',
      status: 'confirmed',
      roomId: 'room-test-1',
      fee: 0,
      paymentStatus: 'paid',
    });

    // Outside window -> 403
    const outsideRes = await request(app)
      .get(`/api/consultations/${appt._id}/room`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(outsideRes.status).toBe(403);

    // Move slot to right now -> participant allowed, non-participant 403
    await Appointment.findByIdAndUpdate(appt._id, {
      slotStart: new Date(Date.now() - 2 * 60 * 1000),
      slotEnd: new Date(Date.now() + 25 * 60 * 1000),
    });

    const intruderRes = await request(app)
      .get(`/api/consultations/${appt._id}/room`)
      .set('Authorization', `Bearer ${other.token}`);
    expect(intruderRes.status).toBe(403);

    const okRoom = await request(app)
      .get(`/api/consultations/${appt._id}/room`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(okRoom.status).toBe(200);
    expect(okRoom.body.data.roomId).toBe('room-test-1');

    // Issue prescription & download PDF
    const rxRes = await request(app)
      .post('/api/prescriptions')
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({
        appointmentId: appt._id,
        diagnosisNote: 'Viral pyrexia',
        medications: [{ name: 'Paracetamol', dose: '500mg', frequency: 'SOS', duration: '3 days' }],
        advice: 'Hydration and rest',
        testsAdvised: ['CBC'],
      });
    expect(rxRes.status).toBe(201);
    const rxId = rxRes.body.data.prescription._id;

    const pdfRes = await request(app)
      .get(`/api/prescriptions/${rxId}/pdf`)
      .set('Authorization', `Bearer ${patient.token}`);
    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers['content-type']).toContain('application/pdf');

    // Review before completion rejected
    const earlyReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ appointmentId: appt._id, rating: 5, comment: 'Great' });
    expect(earlyReview.status).toBe(400);

    // Complete & schedule follow-up
    await request(app)
      .patch(`/api/appointments/${appt._id}/complete`)
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ doctorNotes: 'Recovering well' });

    const followRes = await request(app)
      .post(`/api/appointments/${appt._id}/follow-up`)
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({ slotStart: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString() });
    expect(followRes.status).toBe(201);
    expect(String(followRes.body.data.appointment.followUpOf)).toBe(String(appt._id));

    // Review updates doctor ratingAvg/ratingCount
    const revRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${patient.token}`)
      .send({ appointmentId: appt._id, rating: 5, comment: 'Very attentive!' });
    expect(revRes.status).toBe(201);

    const docProfile = await DoctorProfile.findOne({ user: doctor.id });
    expect(docProfile.ratingAvg).toBe(5);
    expect(docProfile.ratingCount).toBe(1);
  });
});
