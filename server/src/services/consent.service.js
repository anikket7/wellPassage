import mongoose from 'mongoose';
import Consent from '../models/Consent.js';
import MedicalRecord from '../models/MedicalRecord.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import { logAudit } from './audit.service.js';

export async function getAllowedRecordIds(doctorId, patientId) {
  const now = new Date();
  const activeConsents = await Consent.find({
    patient: patientId,
    doctor: doctorId,
    revokedAt: null,
    expiresAt: { $gt: now },
  }).lean();

  if (!activeConsents.length) {
    return [];
  }

  const hasAllScope = activeConsents.some((c) => c.scope === 'all');
  if (hasAllScope) {
    const records = await MedicalRecord.find({ patient: patientId }).select('_id').lean();
    return records.map((r) => r._id);
  }

  const idSet = new Set();
  for (const consent of activeConsents) {
    for (const rid of consent.recordIds || []) {
      idSet.add(String(rid));
    }
  }

  if (!idSet.size) return [];

  const validRecords = await MedicalRecord.find({
    _id: { $in: Array.from(idSet) },
    patient: patientId,
  })
    .select('_id')
    .lean();

  return validRecords.map((r) => r._id);
}

export async function grantConsent({
  patientId,
  doctorId,
  scope = 'records',
  recordIds = [],
  expiresInDays = 30,
  req = null,
}) {
  if (!mongoose.isValidObjectId(doctorId)) {
    throw new ApiError(400, 'Invalid doctor identifier');
  }
  const doctorUser = await User.findOne({ _id: doctorId, role: 'doctor' });
  if (!doctorUser) {
    throw new ApiError(404, 'Doctor not found');
  }

  let validatedRecordIds = [];
  if (scope === 'records') {
    if (recordIds.length > 0) {
      const owned = await MedicalRecord.find({
        _id: { $in: recordIds },
        patient: patientId,
      })
        .select('_id')
        .lean();
      if (owned.length !== recordIds.length) {
        throw new ApiError(403, 'One or more selected records do not belong to you');
      }
      validatedRecordIds = owned.map((r) => r._id);
    }
  }

  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
  const consent = await Consent.create({
    patient: patientId,
    doctor: doctorId,
    scope,
    recordIds: validatedRecordIds,
    grantedAt: new Date(),
    expiresAt,
  });

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'CONSENT_GRANTED',
    resourceType: 'Consent',
    resourceId: consent._id,
    patient: patientId,
    req,
    meta: { doctorId: String(doctorId), scope, recordCount: validatedRecordIds.length },
  });

  return consent;
}

export async function listPatientConsents(patientId) {
  return Consent.find({ patient: patientId })
    .populate('doctor', 'name email')
    .populate('recordIds', 'title type recordDate')
    .sort({ createdAt: -1 })
    .lean();
}

export async function revokeConsent({ patientId, consentId, req = null }) {
  const consent = await Consent.findById(consentId);
  if (!consent) {
    throw new ApiError(404, 'Consent record not found');
  }
  if (String(consent.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this consent record');
  }
  if (!consent.revokedAt) {
    consent.revokedAt = new Date();
    await consent.save();

    await logAudit({
      actor: patientId,
      actorRole: 'patient',
      action: 'CONSENT_REVOKED',
      resourceType: 'Consent',
      resourceId: consent._id,
      patient: patientId,
      req,
      meta: { doctorId: String(consent.doctor) },
    });
  }
  return consent;
}
