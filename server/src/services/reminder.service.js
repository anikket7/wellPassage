import cron from 'node-cron';
import { Queue } from 'bullmq';
import env from '../config/env.js';
import { getRedis } from '../config/redis.js';
import Appointment from '../models/Appointment.js';
import { createNotification } from './notification.service.js';
import logger from '../config/logger.js';

const scheduledRemindersLog = [];
let reminderQueue = null;
let cronTask = null;

function getReminderQueue() {
  if (reminderQueue) return reminderQueue;
  const redis = getRedis();
  if (redis && !redis.isMemory && env.NODE_ENV !== 'test') {
    reminderQueue = new Queue('appointment-reminders', {
      connection: { url: env.REDIS_URL },
    });
  }
  return reminderQueue;
}

export async function scheduleAppointmentReminders(appointment) {
  const startMs = new Date(appointment.slotStart).getTime();
  const nowMs = Date.now();
  const offsets = [
    { label: '24h', msBefore: 24 * 60 * 60 * 1000 },
    { label: '1h', msBefore: 60 * 60 * 1000 },
  ];

  const queue = getReminderQueue();
  const scheduled = [];

  for (const offset of offsets) {
    const fireAt = startMs - offset.msBefore;
    if (fireAt <= nowMs) continue;

    const entry = {
      appointmentId: String(appointment._id),
      offset: offset.label,
      fireAt: new Date(fireAt).toISOString(),
    };

    if (queue) {
      await queue.add('send-reminder', entry, {
        delay: fireAt - nowMs,
        jobId: `reminder-${appointment._id}-${offset.label}`,
        removeOnComplete: true,
      });
    } else {
      scheduledRemindersLog.push(entry);
    }
    scheduled.push(entry);
  }

  return scheduled;
}

export function getScheduledReminders(appointmentId) {
  if (!appointmentId) return scheduledRemindersLog;
  return scheduledRemindersLog.filter((r) => r.appointmentId === String(appointmentId));
}

export function clearScheduledReminders() {
  scheduledRemindersLog.length = 0;
}

export function startReminderCron() {
  if (cronTask || env.NODE_ENV === 'test') return;
  cronTask = cron.schedule('*/15 * * * *', async () => {
    try {
      const now = new Date();
      const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
      const upcoming = await Appointment.find({
        status: 'confirmed',
        slotStart: { $gte: now, $lte: in24h },
      })
        .populate('patient', 'name email')
        .populate('doctor', 'name')
        .limit(50);

      for (const appt of upcoming) {
        if ((appt.reminderSentAt || []).length >= 2) continue;
        const hoursAway = (new Date(appt.slotStart) - now) / (1000 * 60 * 60);
        if (hoursAway <= 24.2 && (appt.reminderSentAt || []).length === 0) {
          await createNotification({
            userId: appt.patient._id,
            type: 'appointment_reminder',
            title: 'Consultation Reminder',
            body: `Reminder: Your consultation with Dr. ${appt.doctor?.name} is scheduled within 24 hours.`,
            link: '/patient/appointments',
            email: { to: appt.patient.email },
          });
          appt.reminderSentAt.push(now);
          await appt.save();
        }
      }
    } catch (err) {
      logger.warn({ err: err.message }, 'Reminder cron sweep warning');
    }
  });
}

export function stopReminderCron() {
  if (cronTask) {
    cronTask.stop();
    cronTask = null;
  }
}
