import mongoose from 'mongoose';
import User from '../models/User.js';
import PatientProfile from '../models/PatientProfile.js';
import DoctorProfile from '../models/DoctorProfile.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Chunk from '../models/Chunk.js';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import Summary from '../models/Summary.js';
import Vital from '../models/Vital.js';
import Consent from '../models/Consent.js';
import AuditLog from '../models/AuditLog.js';
import Faq from '../models/Faq.js';
import ContactMessage from '../models/ContactMessage.js';
import ApiError from '../utils/ApiError.js';
import { sendMail } from './email.service.js';
import { readStoredFile, deleteFile } from './storage.service.js';
import { logAudit } from './audit.service.js';
import { APP_NAME } from '../config/env.js';

export async function listDoctorsForAdmin({ status } = {}) {
  const filter = {};
  if (status && status !== 'all') filter.verificationStatus = status;
  return DoctorProfile.find(filter)
    .populate('user', 'name email phone isActive createdAt')
    .sort({ createdAt: -1 })
    .lean();
}

export async function getDoctorForAdmin(id) {
  const doc = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] })
    .populate('user', 'name email phone isActive createdAt')
    .lean();
  if (!doc) throw new ApiError(404, 'Doctor profile not found');
  return doc;
}

export async function getDoctorDocumentBuffer(id, docIndex) {
  const profile = await getDoctorForAdmin(id);
  const docItem = profile.documents?.[Number(docIndex)];
  if (!docItem) throw new ApiError(404, 'Document not found');
  const buffer = await readStoredFile({
    fileUrl: docItem.url,
    filePublicId: docItem.publicId,
  });
  return { docItem, buffer };
}

export async function verifyDoctor({ id, status, rejectionReason = '', adminId, req = null }) {
  const profile = await DoctorProfile.findOne({ $or: [{ _id: id }, { user: id }] }).populate(
    'user',
    'name email'
  );
  if (!profile) throw new ApiError(404, 'Doctor profile not found');

  profile.verificationStatus = status;
  profile.rejectionReason = status === 'rejected' ? rejectionReason : '';
  await profile.save();

  if (profile.user?.email) {
    const subj =
      status === 'approved'
        ? `${APP_NAME}: Your specialist account has been approved!`
        : `${APP_NAME}: Action needed on your verification application`;
    const body =
      status === 'approved'
        ? `Hello Dr. ${profile.user.name}, your medical registration has been verified. Patients can now discover and book consultations with you.`
        : `Hello Dr. ${profile.user.name}, your verification was not approved. Reason: ${rejectionReason || 'Please upload clear registration documents and re-submit.'}`;
    await sendMail({
      to: profile.user.email,
      subject: subj,
      text: body,
      html: `<p>${body}</p>`,
      meta: { type: 'doctor_verification', status },
    });
  }

  await logAudit({
    actor: adminId,
    actorRole: 'admin',
    action: 'DOCTOR_VERIFIED',
    resourceType: 'DoctorProfile',
    resourceId: profile._id,
    req,
    meta: { status, rejectionReason },
  });

  return profile;
}

export async function listUsers({ role, isActive, q } = {}) {
  const filter = {};
  if (role) filter.role = role;
  if (isActive !== undefined && isActive !== '')
    filter.isActive = isActive === 'true' || isActive === true;
  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }
  return User.find(filter).sort({ createdAt: -1 }).limit(100).lean();
}

export async function updateUserStatus({ userId, isActive, adminId, req = null }) {
  if (String(userId) === String(adminId) && !isActive) {
    throw new ApiError(400, 'Cannot deactivate your own admin account');
  }
  const user = await User.findByIdAndUpdate(userId, { $set: { isActive } }, { new: true });
  if (!user) throw new ApiError(404, 'User not found');

  await logAudit({
    actor: adminId,
    actorRole: 'admin',
    action: 'USER_STATUS_CHANGED',
    resourceType: 'User',
    resourceId: user._id,
    req,
    meta: { isActive },
  });

  return user;
}

export async function listAllAppointments({ status } = {}) {
  const filter = {};
  if (status) filter.status = status;
  return Appointment.find(filter)
    .populate('patient', 'name email')
    .populate('doctor', 'name email')
    .sort({ slotStart: -1 })
    .limit(100)
    .lean();
}

async function resolveUserFilter(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return null;
  if (mongoose.Types.ObjectId.isValid(trimmed)) return trimmed;
  const regex = new RegExp(trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const matches = await User.find({ $or: [{ email: regex }, { name: regex }] })
    .select('_id')
    .limit(50)
    .lean();
  return { $in: matches.map((u) => u._id) };
}

export async function listAuditLogs({ actor, action, patient, from, to, limit = 150 } = {}) {
  const filter = {};
  if (actor) filter.actor = await resolveUserFilter(actor);
  if (action) filter.action = new RegExp(action, 'i');
  if (patient) filter.patient = await resolveUserFilter(patient);
  if (from || to) {
    filter.createdAt = {};
    if (from) filter.createdAt.$gte = new Date(from);
    if (to) filter.createdAt.$lte = new Date(to);
  }
  return AuditLog.find(filter)
    .populate('actor', 'name email role')
    .populate('patient', 'name email')
    .sort({ createdAt: -1 })
    .limit(Math.min(500, Number(limit) || 150))
    .lean();
}

export async function getAdminStats() {
  const [
    totalUsers,
    totalDoctors,
    approvedDoctors,
    pendingDoctors,
    totalAppointments,
    totalRecords,
    appointmentsByStatus,
    specializationDistribution,
    paidRevenueAgg,
    signupsSeries,
  ] = await Promise.all([
    User.countDocuments({}),
    DoctorProfile.countDocuments({}),
    DoctorProfile.countDocuments({ verificationStatus: 'approved' }),
    DoctorProfile.countDocuments({ verificationStatus: 'pending' }),
    Appointment.countDocuments({}),
    MedicalRecord.countDocuments({}),
    Appointment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    DoctorProfile.aggregate([
      { $match: { verificationStatus: 'approved' } },
      { $group: { _id: '$specialization', count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    Payment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, revenue: { $sum: '$amount' } } },
    ]),
    User.aggregate([
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          signups: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
  ]);

  return {
    kpis: {
      totalUsers,
      totalDoctors,
      approvedDoctors,
      pendingDoctors,
      totalAppointments,
      totalRecords,
      totalRevenue: paidRevenueAgg[0]?.revenue || 0,
    },
    appointmentsByStatus: appointmentsByStatus.map((x) => ({ status: x._id, count: x.count })),
    specializationDistribution: specializationDistribution.map((x) => ({
      specialization: x._id,
      count: x.count,
    })),
    signupsSeries: signupsSeries.map((x) => ({ date: x._id, signups: x.signups })),
  };
}

export async function getAiMetrics() {
  const [totalRecords, processed, failed, avgTimeAgg, totalSummaries, feedbackAgg] =
    await Promise.all([
      MedicalRecord.countDocuments({}),
      MedicalRecord.countDocuments({ processingStatus: 'processed' }),
      MedicalRecord.countDocuments({ processingStatus: 'failed' }),
      MedicalRecord.aggregate([
        { $match: { processingTimeMs: { $ne: null } } },
        { $group: { _id: null, avgMs: { $avg: '$processingTimeMs' } } },
      ]),
      Summary.countDocuments({}),
      Summary.aggregate([
        { $project: { fbCount: { $size: { $ifNull: ['$feedback', []] } } } },
        { $group: { _id: null, totalFeedback: { $sum: '$fbCount' } } },
      ]),
    ]);

  const failureRate = totalRecords ? Number(((failed / totalRecords) * 100).toFixed(2)) : 0;
  const totalFeedback = feedbackAgg[0]?.totalFeedback || 0;
  const feedbackRatio = totalSummaries ? Number((totalFeedback / totalSummaries).toFixed(2)) : 0;

  return {
    totalRecords,
    processed,
    failed,
    failureRate,
    avgProcessingTimeMs: Math.round(avgTimeAgg[0]?.avgMs || 0),
    totalSummaries,
    totalFeedback,
    feedbackRatio,
  };
}

export async function listFaqsAdmin() {
  return Faq.find({}).sort({ order: 1, createdAt: 1 }).lean();
}
export async function createFaqAdmin(payload) {
  return Faq.create(payload);
}
export async function updateFaqAdmin(id, payload) {
  const faq = await Faq.findByIdAndUpdate(id, { $set: payload }, { new: true });
  if (!faq) throw new ApiError(404, 'FAQ not found');
  return faq;
}
export async function deleteFaqAdmin(id) {
  await Faq.findByIdAndDelete(id);
  return { deleted: true };
}

export async function listContactMessages() {
  return ContactMessage.find({}).sort({ createdAt: -1 }).limit(100).lean();
}
export async function updateContactMessageStatus(id, status) {
  const msg = await ContactMessage.findByIdAndUpdate(id, { $set: { status } }, { new: true });
  if (!msg) throw new ApiError(404, 'Contact message not found');
  return msg;
}

// DPDP Act 2023 Patient Data Export & Account Anonymization/Deletion
export async function exportPatientData({ patientId, req = null }) {
  const [user, profile, records, appointments, vitals, consents] = await Promise.all([
    User.findById(patientId).lean(),
    PatientProfile.findOne({ user: patientId }).lean(),
    MedicalRecord.find({ patient: patientId }).select('-ocrText').lean(),
    Appointment.find({ patient: patientId }).lean(),
    Vital.find({ patient: patientId }).lean(),
    Consent.find({ patient: patientId }).lean(),
  ]);

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'DATA_EXPORTED',
    resourceType: 'User',
    resourceId: patientId,
    patient: patientId,
    req,
  });

  return {
    exportedAt: new Date().toISOString(),
    user,
    profile,
    records,
    appointments,
    vitals,
    consents,
  };
}

export async function deleteAndAnonymizePatientAccount({ patientId, req = null }) {
  const records = await MedicalRecord.find({ patient: patientId });
  for (const rec of records) {
    await deleteFile({
      fileUrl: rec.fileUrl,
      filePublicId: rec.filePublicId,
      mimeType: rec.mimeType,
    });
  }

  await Promise.all([
    Chunk.deleteMany({ patient: patientId }),
    MedicalRecord.deleteMany({ patient: patientId }),
    Vital.deleteMany({ patient: patientId }),
    PatientProfile.deleteMany({ user: patientId }),
    Consent.updateMany(
      { patient: patientId, revokedAt: null },
      { $set: { revokedAt: new Date() } }
    ),
    User.findByIdAndUpdate(patientId, {
      $set: {
        name: 'Deleted User',
        email: `deleted_${patientId}@anonymized.local`,
        phone: '',
        avatarUrl: '',
        isActive: false,
      },
    }),
  ]);

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'ACCOUNT_DELETED_ANONYMIZED',
    resourceType: 'User',
    resourceId: patientId,
    patient: patientId,
    req,
  });

  return { deleted: true };
}
