import crypto from 'node:crypto';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import Consent from '../models/Consent.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { refundPayment } from './payment.service.js';
import { createNotification } from './notification.service.js';
import { scheduleAppointmentReminders } from './reminder.service.js';
import { logAudit } from './audit.service.js';

let summaryTriggerHook = null;

export function registerSummaryHook(fn) {
  summaryTriggerHook = fn;
}

const VALID_TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['completed', 'cancelled', 'no_show'],
  completed: [],
  cancelled: [],
  no_show: [],
};

function assertTransition(current, next) {
  const allowed = VALID_TRANSITIONS[current] || [];
  if (!allowed.includes(next)) {
    throw new ApiError(400, `Cannot transition appointment from "${current}" to "${next}"`);
  }
}

export async function bookAppointment({
  patientId,
  doctorId,
  forMember = null,
  slotStart,
  slotEnd,
  mode = 'video',
  reason,
  symptoms = [],
  shareScope = 'records',
  sharedRecordIds = [],
  req = null,
}) {
  const doctorProfile = await DoctorProfile.findOne({
    user: doctorId,
    verificationStatus: 'approved',
  }).lean();
  if (!doctorProfile) {
    throw new ApiError(404, 'Selected doctor is not verified or unavailable');
  }

  const start = new Date(slotStart);
  const end = slotEnd ? new Date(slotEnd) : new Date(start.getTime() + 20 * 60 * 1000);
  if (Number.isNaN(start.getTime()) || start <= new Date()) {
    throw new ApiError(400, 'Appointment slot must be in the future');
  }

  const roomId = `sehatsetu-${crypto.randomBytes(8).toString('hex')}`;
  let appointment;
  try {
    appointment = await Appointment.create({
      patient: patientId,
      doctor: doctorId,
      forMember: forMember || null,
      slotStart: start,
      slotEnd: end,
      mode,
      reason,
      symptoms,
      status: 'pending',
      roomId,
      fee: doctorProfile.consultationFee,
      paymentStatus: doctorProfile.consultationFee === 0 ? 'paid' : 'unpaid',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'This slot has already been booked');
    }
    throw err;
  }

  if (shareScope === 'all' || (sharedRecordIds && sharedRecordIds.length > 0)) {
    const expiresAt = new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
    await Consent.create({
      patient: patientId,
      doctor: doctorId,
      scope: shareScope === 'all' ? 'all' : 'records',
      recordIds: shareScope === 'all' ? [] : sharedRecordIds,
      grantedAt: new Date(),
      expiresAt,
    });
  }

  const [patientUser, doctorUser] = await Promise.all([
    User.findById(patientId).select('name email'),
    User.findById(doctorId).select('name email'),
  ]);

  await createNotification({
    userId: doctorId,
    type: 'appointment_booked',
    title: 'New Consultation Request',
    body: `${patientUser?.name || 'A patient'} booked a consultation for ${start.toLocaleString()}.`,
    link: '/doctor/appointments',
    email: doctorUser?.email ? { to: doctorUser.email } : null,
  });

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'APPOINTMENT_BOOKED',
    resourceType: 'Appointment',
    resourceId: appointment._id,
    patient: patientId,
    req,
  });

  return appointment;
}

export async function listAppointments({ user, status, tab }) {
  const filter = user.role === 'doctor' ? { doctor: user._id } : { patient: user._id };

  if (status) {
    filter.status = status;
  } else if (tab === 'upcoming') {
    filter.status = { $in: ['pending', 'confirmed'] };
  } else if (tab === 'past') {
    filter.status = { $in: ['completed', 'no_show'] };
  } else if (tab === 'cancelled') {
    filter.status = 'cancelled';
  }

  return Appointment.find(filter)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email')
    .sort({ slotStart: tab === 'past' ? -1 : 1 })
    .lean();
}

export async function getAppointmentById({ appointmentId, user }) {
  const appt = await Appointment.findById(appointmentId)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email')
    .lean();
  if (!appt) throw new ApiError(404, 'Appointment not found');

  const isParticipant =
    String(appt.patient?._id || appt.patient) === String(user._id) ||
    String(appt.doctor?._id || appt.doctor) === String(user._id) ||
    user.role === 'admin';
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied');
  }
  return appt;
}

export async function confirmAppointment({ appointmentId, doctorId, req = null }) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  if (String(appt.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Only the assigned doctor can confirm this appointment');
  }
  assertTransition(appt.status, 'confirmed');

  if (appt.fee > 0 && appt.paymentStatus !== 'paid') {
    throw new ApiError(400, 'Unpaid appointments cannot be confirmed');
  }

  appt.status = 'confirmed';
  await appt.save();

  await scheduleAppointmentReminders(appt);

  if (summaryTriggerHook) {
    await summaryTriggerHook(appt._id).catch(() => {});
  }

  const patientUser = await User.findById(appt.patient).select('name email');
  await createNotification({
    userId: appt.patient,
    type: 'appointment_confirmed',
    title: 'Appointment Confirmed',
    body: `Your consultation on ${new Date(appt.slotStart).toLocaleString()} has been confirmed.`,
    link: '/patient/appointments',
    email: patientUser?.email ? { to: patientUser.email } : null,
  });

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'APPOINTMENT_CONFIRMED',
    resourceType: 'Appointment',
    resourceId: appt._id,
    patient: appt.patient,
    req,
  });

  return appt;
}

export async function cancelAppointment({ appointmentId, user, cancelReason = '', req = null }) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');

  const isPatient = String(appt.patient) === String(user._id);
  const isDoctor = String(appt.doctor) === String(user._id);
  if (!isPatient && !isDoctor) {
    throw new ApiError(403, 'Access denied');
  }

  assertTransition(appt.status, 'cancelled');

  const hoursBeforeStart = (new Date(appt.slotStart).getTime() - Date.now()) / (1000 * 60 * 60);
  const eligibleForRefund = isDoctor || hoursBeforeStart >= 4;

  appt.status = 'cancelled';
  appt.cancelledBy = user._id;
  appt.cancelReason = cancelReason;
  await appt.save();

  let refunded = false;
  if (eligibleForRefund && appt.paymentStatus === 'paid') {
    const refund = await refundPayment({
      appointment: appt,
      actorId: user._id,
      actorRole: user.role,
      req,
    });
    refunded = Boolean(refund);
  }

  const targetUserId = isPatient ? appt.doctor : appt.patient;
  const targetUser = await User.findById(targetUserId).select('email');
  await createNotification({
    userId: targetUserId,
    type: 'appointment_cancelled',
    title: 'Appointment Cancelled',
    body: `Consultation scheduled for ${new Date(appt.slotStart).toLocaleString()} was cancelled.${refunded ? ' A full refund has been initiated.' : ''}`,
    link: isPatient ? '/doctor/appointments' : '/patient/appointments',
    email: targetUser?.email ? { to: targetUser.email } : null,
  });

  return { appointment: appt, refunded };
}

export async function completeAppointment({
  appointmentId,
  doctorId,
  doctorNotes = '',
  req = null,
}) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  if (String(appt.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Only the assigned doctor can complete this appointment');
  }
  assertTransition(appt.status, 'completed');

  appt.status = 'completed';
  if (doctorNotes) appt.doctorNotes = doctorNotes;
  await appt.save();

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'APPOINTMENT_COMPLETED',
    resourceType: 'Appointment',
    resourceId: appt._id,
    patient: appt.patient,
    req,
  });

  return appt;
}

export async function markNoShow({ appointmentId, doctorId }) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  if (String(appt.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Only the assigned doctor can mark no-show');
  }
  assertTransition(appt.status, 'no_show');
  appt.status = 'no_show';
  await appt.save();
  return appt;
}

export async function rescheduleAppointment({ appointmentId, user, slotStart, slotEnd }) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  const isParticipant =
    String(appt.patient) === String(user._id) || String(appt.doctor) === String(user._id);
  if (!isParticipant) throw new ApiError(403, 'Access denied');

  if (!['pending', 'confirmed'].includes(appt.status)) {
    throw new ApiError(400, 'Only pending or confirmed appointments can be rescheduled');
  }

  const nextStart = new Date(slotStart);
  const nextEnd = slotEnd ? new Date(slotEnd) : new Date(nextStart.getTime() + 20 * 60 * 1000);
  if (Number.isNaN(nextStart.getTime()) || nextStart <= new Date()) {
    throw new ApiError(400, 'New slot must be in the future');
  }

  appt.slotStart = nextStart;
  appt.slotEnd = nextEnd;
  try {
    await appt.save();
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Requested new slot is already booked');
    }
    throw err;
  }

  await scheduleAppointmentReminders(appt);

  const otherId = String(appt.patient) === String(user._id) ? appt.doctor : appt.patient;
  const otherUser = await User.findById(otherId).select('email');
  await createNotification({
    userId: otherId,
    type: 'appointment_rescheduled',
    title: 'Appointment Rescheduled',
    body: `Your consultation has been moved to ${nextStart.toLocaleString()}.`,
    link:
      String(appt.patient) === String(otherId) ? '/patient/appointments' : '/doctor/appointments',
    email: otherUser?.email ? { to: otherUser.email } : null,
  });

  return appt;
}

export async function createFollowUp({
  originalAppointmentId,
  doctorId,
  slotStart,
  slotEnd,
  reason,
}) {
  const original = await Appointment.findById(originalAppointmentId);
  if (!original) throw new ApiError(404, 'Original appointment not found');
  if (String(original.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Only the treating doctor can schedule a follow-up');
  }

  const start = new Date(slotStart);
  const end = slotEnd ? new Date(slotEnd) : new Date(start.getTime() + 20 * 60 * 1000);

  let followUp;
  try {
    followUp = await Appointment.create({
      patient: original.patient,
      doctor: doctorId,
      forMember: original.forMember,
      slotStart: start,
      slotEnd: end,
      mode: original.mode,
      reason: reason || `Follow-up: ${original.reason}`,
      status: 'confirmed',
      roomId: `sehatsetu-${crypto.randomBytes(8).toString('hex')}`,
      followUpOf: original._id,
      fee: 0,
      paymentStatus: 'paid',
    });
  } catch (err) {
    if (err.code === 11000) {
      throw new ApiError(409, 'Follow-up slot is already booked');
    }
    throw err;
  }

  await scheduleAppointmentReminders(followUp);
  return followUp;
}
