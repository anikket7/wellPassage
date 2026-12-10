import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as vitalService from '../services/vital.service.js';

const createVitalSchema = z.object({
  body: z.object({
    type: z.enum(['bp', 'sugar', 'weight', 'spo2', 'temperature', 'heart_rate']),
    value: z.union([
      z.coerce.number(),
      z.object({ systolic: z.coerce.number(), diastolic: z.coerce.number() }),
    ]),
    unit: z.string().trim().min(1).max(30),
    measuredAt: z.string().optional(),
    note: z.string().trim().max(300).optional().default(''),
  }),
});

const router = Router();
router.use(authenticate, requireRole('patient'));

router.post(
  '/',
  validate(createVitalSchema),
  asyncHandler(async (req, res) => {
    const vital = await vitalService.createVital(req.user._id, {
      ...req.body,
      measuredAt: req.body.measuredAt ? new Date(req.body.measuredAt) : new Date(),
    });
    return sendSuccess(res, { statusCode: 201, message: 'Vital logged', data: { vital } });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const vitals = await vitalService.listVitals(req.user._id, req.query);
    return sendSuccess(res, { data: { vitals } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    await vitalService.deleteVital(req.user._id, req.params.id);
    return sendSuccess(res, { message: 'Vital entry deleted' });
  })
);

export default router;
