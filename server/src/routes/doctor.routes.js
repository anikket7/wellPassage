import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import { uploadMedicalFiles } from '../middlewares/upload.middleware.js';
import * as doctorService from '../services/doctor.service.js';
import { suggestSpecializations } from '../services/matching.service.js';

const matchSchema = z.object({
  body: z.object({
    complaint: z.string().trim().min(2).max(1000),
  }),
});

const updateDoctorProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(20).optional(),
    language: z.enum(['en', 'hi', 'pa']).optional(),
    specialization: z.string().trim().min(2).max(100).optional(),
    subSpecialties: z.array(z.string().trim()).optional(),
    licenseNumber: z.string().trim().max(80).optional(),
    registrationCouncil: z.string().trim().max(120).optional(),
    experienceYears: z.coerce.number().min(0).max(80).optional(),
    qualifications: z.array(z.string().trim()).optional(),
    languages: z.array(z.string().trim()).optional(),
    consultationFee: z.coerce.number().min(0).max(50000).optional(),
    bio: z.string().trim().max(2000).optional(),
    hospitalAffiliation: z.string().trim().max(200).optional(),
  }),
});

const availabilitySchema = z.object({
  body: z.object({
    availability: z.array(
      z.object({
        dayOfWeek: z.coerce.number().int().min(0).max(6),
        startTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
        endTime: z.string().regex(/^\d{2}:\d{2}$/, 'Use HH:MM format'),
        slotMinutes: z.coerce.number().int().min(10).max(120).default(20),
      })
    ),
  }),
});

const timeOffSchema = z.object({
  body: z.object({
    from: z.string().min(1),
    to: z.string().min(1),
    reason: z.string().trim().max(200).optional().default(''),
  }),
});

const router = Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { doctors, meta } = await doctorService.searchDoctors(req.query);
    return sendSuccess(res, { data: { doctors }, meta });
  })
);

router.post(
  '/match',
  validate(matchSchema),
  asyncHandler(async (req, res) => {
    const suggestions = suggestSpecializations(req.body.complaint);
    return sendSuccess(res, { data: { suggestions } });
  })
);

router.get(
  '/me/profile',
  authenticate,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const data = await doctorService.getMyDoctorProfile(req.user._id);
    return sendSuccess(res, { data });
  })
);

router.put(
  '/me/profile',
  authenticate,
  requireRole('doctor'),
  validate(updateDoctorProfileSchema),
  asyncHandler(async (req, res) => {
    const data = await doctorService.updateMyDoctorProfile(req.user._id, req.body);
    return sendSuccess(res, { message: 'Doctor profile updated', data });
  })
);

router.post(
  '/me/documents',
  authenticate,
  requireRole('doctor'),
  uploadMedicalFiles('files'),
  asyncHandler(async (req, res) => {
    const profile = await doctorService.uploadDoctorDocuments(req.user._id, req.files);
    return sendSuccess(res, { statusCode: 201, message: 'Documents uploaded', data: { profile } });
  })
);

router.put(
  '/me/availability',
  authenticate,
  requireRole('doctor'),
  validate(availabilitySchema),
  asyncHandler(async (req, res) => {
    const profile = await doctorService.updateAvailability(req.user._id, req.body.availability);
    return sendSuccess(res, { message: 'Availability saved', data: { profile } });
  })
);

router.post(
  '/me/time-off',
  authenticate,
  requireRole('doctor'),
  validate(timeOffSchema),
  asyncHandler(async (req, res) => {
    const profile = await doctorService.addTimeOff(req.user._id, req.body);
    return sendSuccess(res, { statusCode: 201, message: 'Time-off added', data: { profile } });
  })
);

router.delete(
  '/me/time-off/:id',
  authenticate,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const profile = await doctorService.removeTimeOff(req.user._id, req.params.id);
    return sendSuccess(res, { message: 'Time-off removed', data: { profile } });
  })
);

router.get(
  '/me/dashboard',
  authenticate,
  requireRole('doctor'),
  asyncHandler(async (req, res) => {
    const data = await doctorService.getDoctorDashboard(req.user._id);
    return sendSuccess(res, { data });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const doctor = await doctorService.getDoctorPublicProfile(req.params.id);
    return sendSuccess(res, { data: { doctor } });
  })
);

router.get(
  '/:id/slots',
  asyncHandler(async (req, res) => {
    const slots = await doctorService.getDoctorSlots(req.params.id, req.query.date);
    return sendSuccess(res, { data: { slots } });
  })
);

router.get(
  '/:id/reviews',
  asyncHandler(async (req, res) => {
    const reviews = await doctorService.getDoctorReviews(req.params.id);
    return sendSuccess(res, { data: { reviews } });
  })
);

export default router;
