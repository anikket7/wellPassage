import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as adminService from '../services/admin.service.js';

const verifyDoctorSchema = z.object({
  body: z.object({
    status: z.enum(['approved', 'rejected']),
    rejectionReason: z.string().trim().max(500).optional().default(''),
  }),
});

const userStatusSchema = z.object({
  body: z.object({
    isActive: z.boolean(),
  }),
});

const faqSchema = z.object({
  body: z.object({
    question: z.string().trim().min(3),
    answer: z.string().trim().min(3),
    lang: z.enum(['en', 'hi', 'pa']).default('en'),
    order: z.coerce.number().int().default(0),
  }),
});

const contactStatusSchema = z.object({
  body: z.object({
    status: z.enum(['new', 'read', 'resolved']),
  }),
});

const router = Router();
router.use(authenticate, requireRole('admin'));

router.get(
  '/doctors',
  asyncHandler(async (req, res) => {
    const doctors = await adminService.listDoctorsForAdmin(req.query);
    return sendSuccess(res, { data: { doctors } });
  })
);

router.get(
  '/doctors/:id',
  asyncHandler(async (req, res) => {
    const doctor = await adminService.getDoctorForAdmin(req.params.id);
    return sendSuccess(res, { data: { doctor } });
  })
);

router.get(
  '/doctors/:id/documents/:docIndex/file',
  asyncHandler(async (req, res) => {
    const { docItem, buffer } = await adminService.getDoctorDocumentBuffer(
      req.params.id,
      req.params.docIndex
    );
    const isPdf = docItem.title?.toLowerCase().endsWith('.pdf');
    res.setHeader('Content-Type', isPdf ? 'application/pdf' : 'image/png');
    return res.send(buffer);
  })
);

router.patch(
  '/doctors/:id/verify',
  validate(verifyDoctorSchema),
  asyncHandler(async (req, res) => {
    const doctor = await adminService.verifyDoctor({
      id: req.params.id,
      ...req.body,
      adminId: req.user._id,
      req,
    });
    return sendSuccess(res, { message: `Doctor ${req.body.status}`, data: { doctor } });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await adminService.listUsers(req.query);
    return sendSuccess(res, { data: { users } });
  })
);

router.patch(
  '/users/:id/status',
  validate(userStatusSchema),
  asyncHandler(async (req, res) => {
    const user = await adminService.updateUserStatus({
      userId: req.params.id,
      isActive: req.body.isActive,
      adminId: req.user._id,
      req,
    });
    return sendSuccess(res, { message: 'User status updated', data: { user } });
  })
);

router.get(
  '/appointments',
  asyncHandler(async (req, res) => {
    const appointments = await adminService.listAllAppointments(req.query);
    return sendSuccess(res, { data: { appointments } });
  })
);

router.get(
  '/audit-logs',
  asyncHandler(async (req, res) => {
    const logs = await adminService.listAuditLogs(req.query);
    if (req.query.format === 'csv') {
      const header = 'timestamp,action,actorRole,actorEmail,resourceType,resourceId,patient\n';
      const rows = logs
        .map((l) =>
          [
            new Date(l.createdAt).toISOString(),
            l.action,
            l.actorRole,
            l.actor?.email || '',
            l.resourceType,
            l.resourceId,
            l.patient?.email || l.patient?._id || '',
          ]
            .map((v) => `"${String(v).replace(/"/g, '""')}"`)
            .join(',')
        )
        .join('\n');
      res.setHeader('Content-Type', 'text/csv');
      res.setHeader('Content-Disposition', 'attachment; filename="audit-logs.csv"');
      return res.send(header + rows);
    }
    return sendSuccess(res, { data: { logs } });
  })
);

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const stats = await adminService.getAdminStats();
    return sendSuccess(res, { data: stats });
  })
);

router.get(
  '/ai-metrics',
  asyncHandler(async (_req, res) => {
    const metrics = await adminService.getAiMetrics();
    return sendSuccess(res, { data: metrics });
  })
);

router.get(
  '/faqs',
  asyncHandler(async (_req, res) => {
    const faqs = await adminService.listFaqsAdmin();
    return sendSuccess(res, { data: { faqs } });
  })
);
router.post(
  '/faqs',
  validate(faqSchema),
  asyncHandler(async (req, res) => {
    const faq = await adminService.createFaqAdmin(req.body);
    return sendSuccess(res, { statusCode: 201, data: { faq } });
  })
);
router.put(
  '/faqs/:id',
  validate(faqSchema),
  asyncHandler(async (req, res) => {
    const faq = await adminService.updateFaqAdmin(req.params.id, req.body);
    return sendSuccess(res, { data: { faq } });
  })
);
router.delete(
  '/faqs/:id',
  asyncHandler(async (req, res) => {
    await adminService.deleteFaqAdmin(req.params.id);
    return sendSuccess(res, { message: 'FAQ deleted' });
  })
);

router.get(
  '/contact-messages',
  asyncHandler(async (_req, res) => {
    const messages = await adminService.listContactMessages();
    return sendSuccess(res, { data: { messages } });
  })
);
router.patch(
  '/contact-messages/:id',
  validate(contactStatusSchema),
  asyncHandler(async (req, res) => {
    const message = await adminService.updateContactMessageStatus(req.params.id, req.body.status);
    return sendSuccess(res, { data: { message } });
  })
);

export default router;
