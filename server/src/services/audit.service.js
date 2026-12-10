import AuditLog from '../models/AuditLog.js';
import logger from '../config/logger.js';

export async function logAudit({
  actor = null,
  actorRole = 'anonymous',
  action,
  resourceType = '',
  resourceId = '',
  patient = null,
  req = null,
  meta = {},
}) {
  try {
    await AuditLog.create({
      actor,
      actorRole,
      action,
      resourceType,
      resourceId: resourceId ? String(resourceId) : '',
      patient,
      ip: req?.ip || req?.headers?.['x-forwarded-for'] || '',
      userAgent: req?.headers?.['user-agent'] || '',
      meta,
    });
  } catch (err) {
    logger.error({ err: err.message, action }, 'Failed to write audit log');
  }
}
