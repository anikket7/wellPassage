import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as paymentService from '../services/payment.service.js';

const orderSchema = z.object({
  body: z.object({
    appointmentId: z.string().min(1),
  }),
});

const verifySchema = z.object({
  body: z.object({
    appointmentId: z.string().min(1),
    orderId: z.string().min(1),
    paymentId: z.string().optional().default(''),
    signature: z.string().optional().default(''),
  }),
});

const router = Router();

router.post(
  '/order',
  authenticate,
  requireRole('patient'),
  validate(orderSchema),
  asyncHandler(async (req, res) => {
    const data = await paymentService.createOrder({
      appointmentId: req.body.appointmentId,
      patientId: req.user._id,
      req,
    });
    return sendSuccess(res, { statusCode: 201, data });
  })
);

router.post(
  '/verify',
  authenticate,
  requireRole('patient'),
  validate(verifySchema),
  asyncHandler(async (req, res) => {
    const data = await paymentService.verifyPayment({
      ...req.body,
      patientId: req.user._id,
      req,
    });
    return sendSuccess(res, { message: 'Payment verified', data });
  })
);

router.post(
  '/webhook',
  asyncHandler(async (req, res) => {
    const result = await paymentService.handleWebhook({
      rawBody: JSON.stringify(req.body),
      signature: req.headers['x-razorpay-signature'],
    });
    return sendSuccess(res, { data: result });
  })
);

export default router;
