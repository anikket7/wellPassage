import { Router } from 'express';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import * as notificationService from '../services/notification.service.js';

const router = Router();
router.use(authenticate);

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const data = await notificationService.listNotifications(req.user._id);
    return sendSuccess(res, { data });
  })
);

router.patch(
  '/read-all',
  asyncHandler(async (req, res) => {
    await notificationService.markAllAsRead(req.user._id);
    return sendSuccess(res, { message: 'All notifications marked read' });
  })
);

router.patch(
  '/:id/read',
  asyncHandler(async (req, res) => {
    const notification = await notificationService.markAsRead(req.user._id, req.params.id);
    return sendSuccess(res, { data: { notification } });
  })
);

export default router;
