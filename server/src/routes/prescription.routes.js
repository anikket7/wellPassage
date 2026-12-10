import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole, requireApprovedDoctor } from '../middlewares/rbac.middleware.js';
import * as prescriptionService from '../services/prescription.service.js';

const createPrescriptionSchema = z.object({
  body: z.object({
    appointmentId: z.string().min(1),
    diagnosisNote: z.string().trim().min(2).max(2000),
    medications: z
      .array(
        z.object({
          name: z.string().trim().min(1),
          dose: z.string().trim().min(1),
          frequency: z.string().trim().min(1),
          duration: z.string().trim().min(1),
          instructions: z.string().trim().optional().default(''),
        })
      )
      .default([]),
    advice: z.string().trim().max(2000).optional().default(''),
    testsAdvised: z.array(z.string().trim()).optional().default([]),
    followUpDate: z.string().optional().nullable(),
  }),
});

const router = Router();
router.use(authenticate);

router.post(
  '/',
  requireRole('doctor'),
  requireApprovedDoctor,
  validate(createPrescriptionSchema),
  asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.createPrescription({
      doctorId: req.user._id,
      payload: req.body,
      req,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Prescription issued',
      data: { prescription },
    });
  })
);

router.get(
  '/',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const prescriptions = await prescriptionService.listPrescriptions({ user: req.user });
    return sendSuccess(res, { data: { prescriptions } });
  })
);

router.get(
  '/:id',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const prescription = await prescriptionService.getPrescriptionById({
      id: req.params.id,
      user: req.user,
    });
    return sendSuccess(res, { data: { prescription } });
  })
);

router.get(
  '/:id/pdf',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const { prescription, buffer } = await prescriptionService.getPrescriptionPdf({
      id: req.params.id,
      user: req.user,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="prescription-${prescription._id}.pdf"`
    );
    return res.send(buffer);
  })
);

export default router;
