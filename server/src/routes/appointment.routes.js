import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate, requireVerifiedEmail } from '../middlewares/auth.middleware.js';
import { requireRole, requireApprovedDoctor } from '../middlewares/rbac.middleware.js';
import Appointment from '../models/Appointment.js';
import ApiError from '../utils/ApiError.js';
import * as appointmentService from '../services/appointment.service.js';

const bookSchema = z.object({
  body: z.object({
    doctorId: z.string().min(1),
    forMember: z.string().optional().nullable(),
    slotStart: z.string().min(1),
    slotEnd: z.string().optional(),
    mode: z.enum(['video', 'audio']).default('video'),
    reason: z.string().trim().min(3, 'Please describe the reason for consultation').max(1000),
    symptoms: z.array(z.string().trim()).optional().default([]),
    shareScope: z.enum(['all', 'records', 'none']).default('records'),
    sharedRecordIds: z.array(z.string()).optional().default([]),
  }),
});

const cancelSchema = z.object({
  body: z.object({
    reason: z.string().trim().max(500).optional().default(''),
  }),
});

const rescheduleSchema = z.object({
  body: z.object({
    slotStart: z.string().min(1),
    slotEnd: z.string().optional(),
  }),
});

const completeSchema = z.object({
  body: z.object({
    doctorNotes: z.string().trim().max(4000).optional().default(''),
  }),
});

const followUpSchema = z.object({
  body: z.object({
    slotStart: z.string().min(1),
    slotEnd: z.string().optional(),
    reason: z.string().trim().max(500).optional(),
  }),
});

const router = Router();
router.use(authenticate);

router.post(
  '/',
  requireRole('patient'),
  requireVerifiedEmail,
  validate(bookSchema),
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.bookAppointment({
      patientId: req.user._id,
      ...req.body,
      req,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Appointment booked',
      data: { appointment },
    });
  })
);

router.get(
  '/',
  requireRole('patient', 'doctor'),
  asyncHandler(async (req, res) => {
    const appointments = await appointmentService.listAppointments({
      user: req.user,
      status: req.query.status,
      tab: req.query.tab,
    });
    return sendSuccess(res, { data: { appointments } });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.getAppointmentById({
      appointmentId: req.params.id,
      user: req.user,
    });
    return sendSuccess(res, { data: { appointment } });
  })
);

router.patch(
  '/:id/confirm',
  requireRole('doctor'),
  requireApprovedDoctor,
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.confirmAppointment({
      appointmentId: req.params.id,
      doctorId: req.user._id,
      req,
    });
    return sendSuccess(res, { message: 'Appointment confirmed', data: { appointment } });
  })
);

router.patch(
  '/:id/cancel',
  requireRole('patient', 'doctor'),
  validate(cancelSchema),
  asyncHandler(async (req, res) => {
    const result = await appointmentService.cancelAppointment({
      appointmentId: req.params.id,
      user: req.user,
      cancelReason: req.body.reason,
      req,
    });
    return sendSuccess(res, { message: 'Appointment cancelled', data: result });
  })
);

router.patch(
  '/:id/complete',
  requireRole('doctor'),
  requireApprovedDoctor,
  validate(completeSchema),
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.completeAppointment({
      appointmentId: req.params.id,
      doctorId: req.user._id,
      doctorNotes: req.body.doctorNotes,
      req,
    });
    return sendSuccess(res, { message: 'Appointment completed', data: { appointment } });
  })
);

router.patch(
  '/:id/no-show',
  requireRole('doctor'),
  requireApprovedDoctor,
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.markNoShow({
      appointmentId: req.params.id,
      doctorId: req.user._id,
    });
    return sendSuccess(res, { message: 'Marked as no-show', data: { appointment } });
  })
);

router.patch(
  '/:id/reschedule',
  requireRole('patient', 'doctor'),
  validate(rescheduleSchema),
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.rescheduleAppointment({
      appointmentId: req.params.id,
      user: req.user,
      slotStart: req.body.slotStart,
      slotEnd: req.body.slotEnd,
    });
    return sendSuccess(res, { message: 'Appointment rescheduled', data: { appointment } });
  })
);

router.patch(
  '/:id/notes',
  requireRole('doctor'),
  requireApprovedDoctor,
  validate(completeSchema),
  asyncHandler(async (req, res) => {
    const appt = await Appointment.findById(req.params.id);
    if (!appt || String(appt.doctor) !== String(req.user._id)) {
      throw new ApiError(403, 'Access denied');
    }
    appt.doctorNotes = req.body.doctorNotes;
    await appt.save();
    return sendSuccess(res, { message: 'Notes saved', data: { appointment: appt } });
  })
);

router.post(
  '/:id/follow-up',
  requireRole('doctor'),
  requireApprovedDoctor,
  validate(followUpSchema),
  asyncHandler(async (req, res) => {
    const appointment = await appointmentService.createFollowUp({
      originalAppointmentId: req.params.id,
      doctorId: req.user._id,
      ...req.body,
    });
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Follow-up scheduled',
      data: { appointment },
    });
  })
);

export default router;
