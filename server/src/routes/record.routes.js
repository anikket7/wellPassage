import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate, requireVerifiedEmail } from '../middlewares/auth.middleware.js';
import { requireRole, requireApprovedDoctor } from '../middlewares/rbac.middleware.js';
import { uploadMedicalFiles } from '../middlewares/upload.middleware.js';
import * as recordService from '../services/record.service.js';

const updateRecordSchema = z.object({
  body: z.object({
    title: z.string().trim().min(1).max(200).optional(),
    type: z
      .enum(['prescription', 'lab_report', 'imaging', 'discharge_summary', 'vaccination', 'other'])
      .optional(),
    recordDate: z.string().optional(),
    tags: z.array(z.string().trim()).optional(),
  }),
});

const router = Router();
router.use(authenticate);

router.post(
  '/',
  requireRole('patient'),
  requireVerifiedEmail,
  uploadMedicalFiles('files'),
  asyncHandler(async (req, res) => {
    const records = await recordService.createRecords({
      patientId: req.user._id,
      files: req.files,
      metadata: req.body,
      req,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: `${records.length} record(s) uploaded`,
      data: { records },
    });
  })
);

router.get(
  '/',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const { records, meta } = await recordService.listRecords(req.user._id, req.query);
    return sendSuccess(res, { data: { records }, meta });
  })
);

router.get(
  '/timeline',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const events = await recordService.getTimeline(req.user._id, req.query);
    return sendSuccess(res, { data: { events } });
  })
);

router.get(
  '/patient/:patientId',
  requireRole('doctor'),
  requireApprovedDoctor,
  asyncHandler(async (req, res) => {
    const records = await recordService.getPatientRecordsForDoctor({
      doctorId: req.user._id,
      patientId: req.params.patientId,
      req,
    });
    return sendSuccess(res, { data: { records } });
  })
);

router.get(
  '/:id',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const record = await recordService.getRecordForUser({
      recordId: req.params.id,
      user: req.user,
      req,
    });
    return sendSuccess(res, { data: { record } });
  })
);

router.get(
  '/:id/file',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const { record, buffer } = await recordService.getRecordFile({
      recordId: req.params.id,
      user: req.user,
      req,
    });
    res.setHeader('Content-Type', record.mimeType);
    res.setHeader('Content-Disposition', `inline; filename="${record.title}"`);
    return res.send(buffer);
  })
);

router.get(
  '/:id/status',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const status = await recordService.getRecordStatus(req.user._id, req.params.id);
    return sendSuccess(res, { data: status });
  })
);

router.patch(
  '/:id',
  requireRole('patient'),
  validate(updateRecordSchema),
  asyncHandler(async (req, res) => {
    const record = await recordService.updateRecord(req.user._id, req.params.id, req.body);
    return sendSuccess(res, { message: 'Record updated', data: { record } });
  })
);

router.delete(
  '/:id',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    await recordService.deleteRecord({ patientId: req.user._id, recordId: req.params.id, req });
    return sendSuccess(res, { message: 'Record deleted' });
  })
);

router.post(
  '/:id/reprocess',
  requireRole('patient'),
  asyncHandler(async (req, res) => {
    const record = await recordService.reprocessRecord(req.user._id, req.params.id);
    return sendSuccess(res, { message: 'Reprocessing queued', data: { record } });
  })
);

export default router;
