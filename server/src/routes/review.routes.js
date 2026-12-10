import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as reviewService from '../services/review.service.js';

const reviewSchema = z.object({
  body: z.object({
    appointmentId: z.string().min(1),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).optional().default(''),
  }),
});

const router = Router();

router.post(
  '/',
  authenticate,
  requireRole('patient'),
  validate(reviewSchema),
  asyncHandler(async (req, res) => {
    const review = await reviewService.createReview({
      patientId: req.user._id,
      ...req.body,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you for your review',
      data: { review },
    });
  })
);

router.get(
  '/doctor/:doctorId',
  asyncHandler(async (req, res) => {
    const reviews = await reviewService.listDoctorReviews(req.params.doctorId);
    return sendSuccess(res, { data: { reviews } });
  })
);

export default router;
