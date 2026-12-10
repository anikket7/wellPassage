import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import Appointment from '../models/Appointment.js';
import ApiError from '../utils/ApiError.js';
import { getIO } from '../config/socket.js';

const joinEventSchema = z.object({
  body: z.object({
    event: z.enum(['joined', 'left']),
  }),
});

const router = Router();
router.use(authenticate);

function assertParticipantAndWindow(appointment, userId) {
  const isParticipant =
    String(appointment.patient?._id || appointment.patient) === String(userId) ||
    String(appointment.doctor?._id || appointment.doctor) === String(userId);
  if (!isParticipant) {
    throw new ApiError(403, 'Only consultation participants may access this room');
  }
  if (!['confirmed', 'completed'].includes(appointment.status)) {
    throw new ApiError(403, 'Consultation room is only available for confirmed appointments');
  }

  const now = Date.now();
  const openAt = new Date(appointment.slotStart).getTime() - 15 * 60 * 1000;
  const closeAt = new Date(appointment.slotEnd).getTime() + 60 * 60 * 1000;
  if (now < openAt || now > closeAt) {
    throw new ApiError(
      403,
      'Consultation room is outside the active time window (15m before to 60m after)'
    );
  }
}

router.get(
  '/:appointmentId/room',
  asyncHandler(async (req, res) => {
    const appt = await Appointment.findById(req.params.appointmentId)
      .populate('patient', 'name')
      .populate('doctor', 'name')
      .lean();
    if (!appt) throw new ApiError(404, 'Appointment not found');

    assertParticipantAndWindow(appt, req.user._id);

    return sendSuccess(res, {
      data: {
        roomId: appt.roomId,
        jitsiDomain: 'meet.jit.si',
        mode: appt.mode,
        appointment: appt,
        displayName: req.user.role === 'doctor' ? `Dr. ${req.user.name}` : req.user.name,
      },
    });
  })
);

router.post(
  '/:appointmentId/join-event',
  validate(joinEventSchema),
  asyncHandler(async (req, res) => {
    const appt = await Appointment.findById(req.params.appointmentId).lean();
    if (!appt) throw new ApiError(404, 'Appointment not found');

    assertParticipantAndWindow(appt, req.user._id);

    const io = getIO();
    if (io) {
      io.to(`consult:${appt.roomId}`).emit('room:presence', {
        userId: String(req.user._id),
        role: req.user.role,
        name: req.user.name,
        status: req.body.event,
        at: new Date().toISOString(),
      });
    }

    return sendSuccess(res, {
      message: `Presence recorded: ${req.body.event}`,
      data: { roomId: appt.roomId, event: req.body.event },
    });
  })
);

export default router;
