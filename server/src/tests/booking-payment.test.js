import request from 'supertest';
import { createApp } from '../app.js';
import User from '../models/User.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Notification from '../models/Notification.js';
import Consent from '../models/Consent.js';
import { getTestOutbox } from '../services/email.service.js';
import { getScheduledReminders, clearScheduledReminders } from '../services/reminder.service.js';

const app = createApp();

async function setupUsers() {
  const docReg = await request(app).post('/api/auth/register').send({
    name: 'Dr. Vikram Mehta',
    email: 'vikram@example.com',
    password: 'Password123',
    role: 'doctor',
  });
  const docId = docReg.body.data.user._id;
  await User.updateOne({ _id: docId }, { emailVerified: true });
  await DoctorProfile.updateOne(
    { user: docId },
    {
      verificationStatus: 'approved',
      specialization: 'Cardiology',
      consultationFee: 600,
      languages: ['English', 'Hindi'],
      availability: [
        { dayOfWeek: 0, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 1, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 2, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 3, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 4, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 5, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
        { dayOfWeek: 6, startTime: '09:00', endTime: '17:00', slotMinutes: 30 },
      ],
    }
  );
  const docLogin = await request(app).post('/api/auth/login').send({
    email: 'vikram@example.com',
    password: 'Password123',
  });

  const pat1Reg = await request(app).post('/api/auth/register').send({
    name: 'Suresh Kumar',
    email: 'suresh@example.com',
    password: 'Password123',
    role: 'patient',
  });
  await User.updateOne({ _id: pat1Reg.body.data.user._id }, { emailVerified: true });
  const pat1Login = await request(app).post('/api/auth/login').send({
    email: 'suresh@example.com',
    password: 'Password123',
  });

  const pat2Reg = await request(app).post('/api/auth/register').send({
    name: 'Ananya Verma',
    email: 'ananya@example.com',
    password: 'Password123',
    role: 'patient',
  });
  await User.updateOne({ _id: pat2Reg.body.data.user._id }, { emailVerified: true });
  const pat2Login = await request(app).post('/api/auth/login').send({
    email: 'ananya@example.com',
    password: 'Password123',
  });

  return {
    doctor: { id: docId, token: docLogin.body.data.accessToken },
    patient1: { id: pat1Reg.body.data.user._id, token: pat1Login.body.data.accessToken },
    patient2: { id: pat2Reg.body.data.user._id, token: pat2Login.body.data.accessToken },
  };
}

describe('Phase 4: Doctor Search, Slots, Concurrent Booking, Lifecycle & Payments', () => {
  beforeEach(() => {
    clearScheduledReminders();
  });

  test('Concurrent double-booking is rejected with 409', async () => {
    const { doctor, patient1, patient2 } = await setupUsers();

    const futureDate = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
    const slotsRes = await request(app).get(`/api/doctors/${doctor.id}/slots?date=${futureDate}`);
    expect(slotsRes.status).toBe(200);
    expect(slotsRes.body.data.slots.length).toBeGreaterThan(0);

    const chosenSlot = slotsRes.body.data.slots[0];

    const [r1, r2] = await Promise.all([
      request(app).post('/api/appointments').set('Authorization', `Bearer ${patient1.token}`).send({
        doctorId: doctor.id,
        slotStart: chosenSlot.slotStart,
        slotEnd: chosenSlot.slotEnd,
        reason: 'Chest tightness for 2 days',
        shareScope: 'all',
      }),
      request(app).post('/api/appointments').set('Authorization', `Bearer ${patient2.token}`).send({
        doctorId: doctor.id,
        slotStart: chosenSlot.slotStart,
        slotEnd: chosenSlot.slotEnd,
        reason: 'BP check',
      }),
    ]);

    const statuses = [r1.status, r2.status].sort();
    expect(statuses).toEqual([201, 409]);
  });

  test('Payment gating, status transitions, notifications, reminders, and 4h refund policy', async () => {
    const { doctor, patient1 } = await setupUsers();
    const slotStart = new Date(Date.now() + 48 * 60 * 60 * 1000);
    const slotEnd = new Date(slotStart.getTime() + 30 * 60 * 1000);

    // Book
    const bookRes = await request(app)
      .post('/api/appointments')
      .set('Authorization', `Bearer ${patient1.token}`)
      .send({
        doctorId: doctor.id,
        slotStart: slotStart.toISOString(),
        slotEnd: slotEnd.toISOString(),
        reason: 'Follow-up palpitations',
        shareScope: 'all',
      });
    expect(bookRes.status).toBe(201);
    const apptId = bookRes.body.data.appointment._id;

    // Auto-created consent check
    const consents = await Consent.find({ patient: patient1.id, doctor: doctor.id });
    expect(consents.length).toBe(1);
    expect(consents[0].scope).toBe('all');

    // Unpaid appointment cannot be confirmed
    const unpaidConfirm = await request(app)
      .patch(`/api/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(unpaidConfirm.status).toBe(400);

    // Invalid transition pending -> completed rejected
    const invalidComplete = await request(app)
      .patch(`/api/appointments/${apptId}/complete`)
      .set('Authorization', `Bearer ${doctor.token}`)
      .send({});
    expect(invalidComplete.status).toBe(400);

    // Create payment order & verify (mock)
    const orderRes = await request(app)
      .post('/api/payments/order')
      .set('Authorization', `Bearer ${patient1.token}`)
      .send({ appointmentId: apptId });
    expect(orderRes.status).toBe(201);

    const verifyRes = await request(app)
      .post('/api/payments/verify')
      .set('Authorization', `Bearer ${patient1.token}`)
      .send({
        appointmentId: apptId,
        orderId: orderRes.body.data.orderId,
        paymentId: 'mock_pay_123',
      });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.appointment.paymentStatus).toBe('paid');

    // Now confirm succeeds
    const confirmRes = await request(app)
      .patch(`/api/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(confirmRes.status).toBe(200);
    expect(confirmRes.body.data.appointment.status).toBe('confirmed');

    // Notifications, emails, and reminders (24h & 1h) fired
    const patNotifs = await Notification.find({ user: patient1.id });
    expect(patNotifs.some((n) => n.type === 'appointment_confirmed')).toBe(true);
    expect(getTestOutbox().length).toBeGreaterThan(0);
    expect(getScheduledReminders(apptId).length).toBe(2);

    // Cancel >= 4 hours before start triggers full refund
    const cancelRes = await request(app)
      .patch(`/api/appointments/${apptId}/cancel`)
      .set('Authorization', `Bearer ${patient1.token}`)
      .send({ reason: 'Schedule conflict' });
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.refunded).toBe(true);
    expect(cancelRes.body.data.appointment.paymentStatus).toBe('refunded');

    // Confirming a cancelled appointment is rejected
    const confirmCancelled = await request(app)
      .patch(`/api/appointments/${apptId}/confirm`)
      .set('Authorization', `Bearer ${doctor.token}`);
    expect(confirmCancelled.status).toBe(400);
  });
});
