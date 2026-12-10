import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as consentService from '../services/consent.service.js';

const grantConsentSchema = z.object({
  body: z.object({
    doctorId: z.string().min(1),
    scope: z.enum(['all', 'records']).default('records'),
    recordIds: z.array(z.string()).optional().default([]),
    expiresInDays: z.coerce.number().int().min(1).max(365).optional().default(30),
  }),
});

const router = Router();
router.use(authenticate, requireRole('patient'));

router.post(
  '/',
  validate(grantConsentSchema),
  asyncHandler(async (req, res) => {
    const consent = await consentService.grantConsent({
      patientId: req.user._id,
      ...req.body,
      req,
    });
    return sendSuccess(res, { statusCode: 201, message: 'Consent granted', data: { consent } });
  })
);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const consents = await consentService.listPatientConsents(req.user._id);
    return sendSuccess(res, { data: { consents } });
  })
);

router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    const consent = await consentService.revokeConsent({
      patientId: req.user._id,
      consentId: req.params.id,
      req,
    });
    return sendSuccess(res, { message: 'Consent revoked', data: { consent } });
  })
);

export default router;
