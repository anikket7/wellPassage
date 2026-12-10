import { z } from 'zod';
import { Router } from 'express';
import User from '../models/User.js';
import asyncHandler from '../utils/asyncHandler.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { authRateLimiter } from '../middlewares/rateLimit.middleware.js';
import * as authController from '../controllers/auth.controller.js';
import {
  registerSchema,
  loginSchema,
  verifyEmailSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from '../validators/auth.validator.js';

const router = Router();

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Auth]
 *     summary: Register a new patient or doctor account
 *     responses:
 *       201:
 *         description: Created
 */
router.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  asyncHandler(authController.register)
);

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Auth]
 *     summary: Log in with email and password
 *     responses:
 *       200:
 *         description: Authenticated
 */
router.post('/login', authRateLimiter, validate(loginSchema), asyncHandler(authController.login));

router.post('/refresh', asyncHandler(authController.refresh));
router.post('/logout', asyncHandler(authController.logout));
router.get('/me', authenticate, asyncHandler(authController.getMe));

router.post('/verify-email', validate(verifyEmailSchema), asyncHandler(authController.verifyEmail));
router.post(
  '/resend-verification',
  authenticate,
  authRateLimiter,
  asyncHandler(authController.resendVerification)
);
router.post(
  '/forgot-password',
  authRateLimiter,
  validate(forgotPasswordSchema),
  asyncHandler(authController.forgotPassword)
);
router.post(
  '/reset-password',
  authRateLimiter,
  validate(resetPasswordSchema),
  asyncHandler(authController.resetPassword)
);
router.put(
  '/change-password',
  authenticate,
  validate(changePasswordSchema),
  asyncHandler(authController.changePassword)
);

router.put(
  '/language',
  authenticate,
  validate(z.object({ body: z.object({ language: z.enum(['en', 'hi', 'pa']) }) })),
  asyncHandler(async (req, res) => {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { language: req.body.language } },
      { new: true }
    );
    res.json({ success: true, data: { user: user.toJSON() } });
  })
);

export default router;
