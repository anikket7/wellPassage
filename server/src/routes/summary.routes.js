import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole, requireApprovedDoctor } from '../middlewares/rbac.middleware.js';
import { aiRateLimiter } from '../middlewares/rateLimit.middleware.js';
import * as summaryService from '../services/summary.service.js';

const feedbackSchema = z.object({
  body: z.object({
    itemPath: z.string().min(1),
    reason: z.string().trim().max(500).optional().default('Marked inaccurate by clinician'),
  }),
});

const askSchema = z.object({
  body: z.object({
    question: z.string().trim().min(3).max(500),
  }),
});

const router = Router();
router.use(authenticate, requireRole('doctor'), requireApprovedDoctor);

router.get(
  '/appointment/:id',
  asyncHandler(async (req, res) => {
    const data = await summaryService.getSummaryForAppointment({
      appointmentId: req.params.id,
      doctorId: req.user._id,
      req,
    });
    return sendSuccess(res, { data });
  })
);

router.post(
  '/appointment/:id/regenerate',
  aiRateLimiter,
  asyncHandler(async (req, res) => {
    const summary = await summaryService.generateSummaryForAppointment({
      appointmentId: req.params.id,
      doctorId: req.user._id,
      req,
    });
    return sendSuccess(res, { message: 'Summary regenerated', data: { summary } });
  })
);

router.get(
  '/appointment/:id/export',
  asyncHandler(async (req, res) => {
    const pdfBuffer = await summaryService.exportSummaryPdf({
      appointmentId: req.params.id,
      doctorId: req.user._id,
      req,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="patient-brief-${req.params.id}.pdf"`
    );
    return res.send(pdfBuffer);
  })
);

router.post(
  '/:id/feedback',
  validate(feedbackSchema),
  asyncHandler(async (req, res) => {
    const summary = await summaryService.addSummaryFeedback({
      summaryId: req.params.id,
      doctorId: req.user._id,
      ...req.body,
    });
    return sendSuccess(res, { message: 'Feedback recorded', data: { summary } });
  })
);

router.post(
  '/patient/:patientId/ask',
  aiRateLimiter,
  validate(askSchema),
  asyncHandler(async (req, res) => {
    const result = await summaryService.askPatientQuestion({
      doctorId: req.user._id,
      patientId: req.params.patientId,
      question: req.body.question,
      req,
    });
    return sendSuccess(res, { data: result });
  })
);

export default router;
