import Prescription from '../models/Prescription.js';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { generatePrescriptionPdfBuffer } from './pdf.service.js';
import { createNotification } from './notification.service.js';
import { logAudit } from './audit.service.js';

export async function createPrescription({ doctorId, payload, req = null }) {
  const appt = await Appointment.findById(payload.appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  if (String(appt.doctor) !== String(doctorId)) {
    throw new ApiError(403, 'Only the treating doctor can issue a prescription');
  }
  if (appt.status === 'cancelled') {
    throw new ApiError(400, 'Cannot issue a prescription for a cancelled appointment');
  }

  const prescription = await Prescription.create({
    appointment: appt._id,
    patient: appt.patient,
    doctor: doctorId,
    diagnosisNote: payload.diagnosisNote,
    medications: payload.medications || [],
    advice: payload.advice || '',
    testsAdvised: payload.testsAdvised || [],
    followUpDate: payload.followUpDate ? new Date(payload.followUpDate) : null,
    issuedAt: new Date(),
  });

  const patientUser = await User.findById(appt.patient).select('email name');
  await createNotification({
    userId: appt.patient,
    type: 'prescription_issued',
    title: 'New Digital Prescription Available',
    body: 'Your specialist has issued a digital prescription. You can view and download the PDF in your portal.',
    link: `/patient/prescriptions/${prescription._id}`,
    email: patientUser?.email ? { to: patientUser.email } : null,
  });

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'PRESCRIPTION_ISSUED',
    resourceType: 'Prescription',
    resourceId: prescription._id,
    patient: appt.patient,
    req,
  });

  return prescription;
}

export async function listPrescriptions({ user }) {
  const filter = user.role === 'doctor' ? { doctor: user._id } : { patient: user._id };
  return Prescription.find(filter)
    .populate('patient', 'name email')
    .populate('doctor', 'name email')
    .sort({ issuedAt: -1 })
    .lean();
}

export async function getPrescriptionById({ id, user }) {
  const rx = await Prescription.findById(id)
    .populate('patient', 'name email phone')
    .populate('doctor', 'name email')
    .lean();
  if (!rx) throw new ApiError(404, 'Prescription not found');

  const isParticipant =
    String(rx.patient?._id || rx.patient) === String(user._id) ||
    String(rx.doctor?._id || rx.doctor) === String(user._id);
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied');
  }

  return rx;
}

export async function getPrescriptionPdf({ id, user }) {
  const rx = await getPrescriptionById({ id, user });
  const doctorProfile = await DoctorProfile.findOne({ user: rx.doctor?._id || rx.doctor }).lean();
  const buffer = await generatePrescriptionPdfBuffer({ prescription: rx, doctorProfile });
  return { prescription: rx, buffer };
}
