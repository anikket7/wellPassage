import Vital from '../models/Vital.js';
import ApiError from '../utils/ApiError.js';

export async function createVital(patientId, payload) {
  return Vital.create({
    patient: patientId,
    ...payload,
  });
}

export async function listVitals(patientId, { type, from, to } = {}) {
  const filter = { patient: patientId };
  if (type) filter.type = type;
  if (from || to) {
    filter.measuredAt = {};
    if (from) filter.measuredAt.$gte = new Date(from);
    if (to) filter.measuredAt.$lte = new Date(to);
  }
  return Vital.find(filter).sort({ measuredAt: 1 }).lean();
}

export async function deleteVital(patientId, vitalId) {
  const vital = await Vital.findById(vitalId);
  if (!vital) throw new ApiError(404, 'Vital entry not found');
  if (String(vital.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this vital entry');
  }
  await vital.deleteOne();
  return { deleted: true };
}
