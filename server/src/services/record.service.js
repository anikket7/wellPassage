import MedicalRecord from '../models/MedicalRecord.js';
import Chunk from '../models/Chunk.js';
import ApiError from '../utils/ApiError.js';
import { uploadFile, readStoredFile, deleteFile } from './storage.service.js';
import { getAllowedRecordIds } from './consent.service.js';
import { logAudit } from './audit.service.js';

let ingestionHook = null;

export function registerIngestionHook(fn) {
  ingestionHook = fn;
}

export async function createRecords({ patientId, files, metadata = {}, req = null }) {
  if (!files || !files.length) {
    throw new ApiError(400, 'Please upload at least one PDF, JPG, or PNG file');
  }

  const tags = Array.isArray(metadata.tags)
    ? metadata.tags
    : typeof metadata.tags === 'string' && metadata.tags.trim()
      ? metadata.tags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [];

  const created = [];
  for (let i = 0; i < files.length; i += 1) {
    const file = files[i];
    const stored = await uploadFile({
      buffer: file.buffer,
      originalname: file.originalname,
      mimeType: file.mimetype,
      folder: `records/${patientId}`,
    });

    const baseTitle =
      files.length === 1 && metadata.title
        ? metadata.title
        : file.originalname.replace(/\.[^.]+$/, '');

    const record = await MedicalRecord.create({
      patient: patientId,
      forMember: metadata.forMember || null,
      title: baseTitle,
      type: metadata.type || 'other',
      recordDate: metadata.recordDate ? new Date(metadata.recordDate) : new Date(),
      fileUrl: stored.fileUrl,
      filePublicId: stored.filePublicId,
      mimeType: file.mimetype,
      fileSizeBytes: file.size,
      processingStatus: 'uploaded',
      tags,
    });

    created.push(record);

    if (ingestionHook) {
      await ingestionHook(record._id).catch(() => {});
    }
  }

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'RECORD_UPLOADED',
    resourceType: 'MedicalRecord',
    resourceId: created.map((r) => r._id).join(','),
    patient: patientId,
    req,
    meta: { count: created.length },
  });

  return created;
}

export async function listRecords(patientId, query = {}) {
  const { type, from, to, tag, q, forMember, page = 1, limit = 20 } = query;

  const filter = { patient: patientId };
  if (type) filter.type = type;
  if (forMember) filter.forMember = forMember;
  if (tag) filter.tags = tag;
  if (from || to) {
    filter.recordDate = {};
    if (from) filter.recordDate.$gte = new Date(from);
    if (to) filter.recordDate.$lte = new Date(to);
  }
  if (q) {
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { ocrText: regex }, { tags: regex }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [records, total] = await Promise.all([
    MedicalRecord.find(filter)
      .sort({ recordDate: -1, createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    MedicalRecord.countDocuments(filter),
  ]);

  return {
    records,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  };
}

export async function getRecordForUser({ recordId, user, req = null }) {
  const record = await MedicalRecord.findById(recordId).lean();
  if (!record) throw new ApiError(404, 'Medical record not found');

  if (user.role === 'patient') {
    if (String(record.patient) !== String(user._id)) {
      throw new ApiError(403, 'You do not have access to this medical record');
    }
    return record;
  }

  if (user.role === 'doctor') {
    const allowedIds = await getAllowedRecordIds(user._id, record.patient);
    const isAllowed = allowedIds.some((id) => String(id) === String(record._id));
    if (!isAllowed) {
      throw new ApiError(403, 'Patient has not granted consent for this record');
    }
    await logAudit({
      actor: user._id,
      actorRole: 'doctor',
      action: 'RECORD_VIEWED_BY_DOCTOR',
      resourceType: 'MedicalRecord',
      resourceId: record._id,
      patient: record.patient,
      req,
    });
    return record;
  }

  throw new ApiError(403, 'Access denied');
}

export async function getRecordFile({ recordId, user, req = null }) {
  const record = await getRecordForUser({ recordId, user, req });
  const buffer = await readStoredFile({
    fileUrl: record.fileUrl,
    filePublicId: record.filePublicId,
    mimeType: record.mimeType,
  });
  return { record, buffer };
}

export async function getRecordStatus(patientId, recordId) {
  const record = await MedicalRecord.findById(recordId)
    .select('patient processingStatus processingError ocrConfidence pageCount updatedAt')
    .lean();
  if (!record) throw new ApiError(404, 'Medical record not found');
  if (String(record.patient) !== String(patientId)) {
    throw new ApiError(403, 'Access denied');
  }
  return record;
}

export async function updateRecord(patientId, recordId, updates) {
  const record = await MedicalRecord.findById(recordId);
  if (!record) throw new ApiError(404, 'Medical record not found');
  if (String(record.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this medical record');
  }

  if (updates.title !== undefined) record.title = updates.title;
  if (updates.type !== undefined) record.type = updates.type;
  if (updates.recordDate !== undefined) record.recordDate = new Date(updates.recordDate);
  if (updates.tags !== undefined) record.tags = updates.tags;

  await record.save();
  return record;
}

export async function deleteRecord({ patientId, recordId, req = null }) {
  const record = await MedicalRecord.findById(recordId);
  if (!record) throw new ApiError(404, 'Medical record not found');
  if (String(record.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this medical record');
  }

  await deleteFile({
    fileUrl: record.fileUrl,
    filePublicId: record.filePublicId,
    mimeType: record.mimeType,
  });

  await Chunk.deleteMany({ record: record._id });
  await record.deleteOne();

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'RECORD_DELETED',
    resourceType: 'MedicalRecord',
    resourceId: recordId,
    patient: patientId,
    req,
  });

  return { deleted: true };
}

export async function reprocessRecord(patientId, recordId) {
  const record = await MedicalRecord.findById(recordId);
  if (!record) throw new ApiError(404, 'Medical record not found');
  if (String(record.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this medical record');
  }

  record.processingStatus = 'uploaded';
  record.processingError = '';
  await record.save();

  if (ingestionHook) {
    await ingestionHook(record._id).catch(() => {});
  }
  return record;
}

export async function getPatientRecordsForDoctor({ doctorId, patientId, req = null }) {
  const allowedIds = await getAllowedRecordIds(doctorId, patientId);
  if (!allowedIds.length) {
    throw new ApiError(403, 'No active consent from this patient');
  }

  const records = await MedicalRecord.find({
    _id: { $in: allowedIds },
    patient: patientId,
  })
    .sort({ recordDate: -1 })
    .lean();

  await logAudit({
    actor: doctorId,
    actorRole: 'doctor',
    action: 'RECORD_LIST_VIEWED_BY_DOCTOR',
    resourceType: 'MedicalRecord',
    resourceId: `${records.length}_records`,
    patient: patientId,
    req,
  });

  return records;
}

export async function getTimeline(patientId, { type } = {}) {
  const filter = { patient: patientId };
  if (type) filter.type = type;

  const records = await MedicalRecord.find(filter).sort({ recordDate: -1, createdAt: -1 }).lean();

  const events = [];
  for (const rec of records) {
    const ext = rec.extractedData || {};
    const date = ext.documentDate || rec.recordDate || rec.createdAt;
    const summaryBits = [];

    if (ext.diagnoses?.length) {
      summaryBits.push(`Diagnoses: ${ext.diagnoses.map((d) => d.name).join(', ')}`);
    }
    if (ext.medications?.length) {
      summaryBits.push(
        `Medications: ${ext.medications.map((m) => `${m.name} ${m.dose || ''}`.trim()).join(', ')}`
      );
    }
    if (ext.labValues?.length) {
      const abnormal = ext.labValues.filter((l) => l.flag === 'high' || l.flag === 'low');
      if (abnormal.length) {
        summaryBits.push(
          `Flagged labs: ${abnormal.map((l) => `${l.test} ${l.value} ${l.unit || ''}`.trim()).join(', ')}`
        );
      } else {
        summaryBits.push(`${ext.labValues.length} lab values recorded`);
      }
    }
    if (ext.procedures?.length) {
      summaryBits.push(`Procedures: ${ext.procedures.map((p) => p.name).join(', ')}`);
    }

    events.push({
      recordId: rec._id,
      title: rec.title,
      type: rec.type,
      date,
      providerName: ext.providerName || null,
      processingStatus: rec.processingStatus,
      highlights: summaryBits,
      notes: ext.notes || '',
    });
  }

  events.sort((a, b) => new Date(b.date) - new Date(a.date));
  return events;
}
