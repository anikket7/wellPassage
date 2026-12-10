import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { z } from 'zod';
import { Router } from 'express';
import Faq from '../models/Faq.js';
import ContactMessage from '../models/ContactMessage.js';
import DoctorProfile from '../models/DoctorProfile.js';
import { getRedis } from '../config/redis.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { contactRateLimiter } from '../middlewares/rateLimit.middleware.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const specializationData = JSON.parse(
  fs.readFileSync(path.join(__dirname, '../data/specialization-keywords.json'), 'utf8')
);

const DEFAULT_FAQS = [
  {
    question: 'Does the AI diagnose my condition or suggest medicines?',
    answer:
      'No. WellPassage AI only extracts, organizes, and summarizes your uploaded prescriptions and lab reports so your specialist can review them faster. Only licensed doctors diagnose or prescribe.',
    lang: 'en',
    order: 1,
  },
  {
    question: 'Who can view my uploaded medical records?',
    answer:
      'Only you can access your records by default. Doctors only see the specific records you explicitly share via consent when booking a consultation, and you can revoke consent at any time.',
    lang: 'en',
    order: 2,
  },
  {
    question: 'What happens if I cancel an appointment?',
    answer:
      'Cancellations made 4 or more hours before the scheduled consultation start time receive an automatic full refund.',
    lang: 'en',
    order: 3,
  },
  {
    question: 'Can I book a consultation for my parents or children?',
    answer:
      'Yes. You can add family members in your Patient Profile and upload records or book consultations on their behalf.',
    lang: 'en',
    order: 4,
  },
  {
    question: 'Which file formats are supported for medical records?',
    answer:
      'You can upload PDF documents, JPG, or PNG images up to 10 MB per file. Both digital PDFs and scanned photos are processed.',
    lang: 'en',
    order: 5,
  },
];

const contactSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    email: z.string().trim().email('Valid email address required'),
    subject: z.string().trim().min(3, 'Subject must be at least 3 characters').max(200),
    message: z.string().trim().min(10, 'Message must be at least 10 characters').max(3000),
  }),
});

const router = Router();

router.get(
  '/specializations',
  asyncHandler(async (_req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    const list = Object.entries(specializationData).map(([name, info]) => ({
      name,
      description: info.description,
    }));
    return sendSuccess(res, { data: { specializations: list } });
  })
);

router.get(
  '/faqs',
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=120');
    const lang = ['en', 'hi', 'pa'].includes(req.query.lang) ? req.query.lang : undefined;
    const filter = lang ? { lang } : {};
    let faqs = await Faq.find(filter).sort({ order: 1, createdAt: 1 }).lean();

    if (faqs.length === 0 && (!lang || lang === 'en')) {
      faqs = DEFAULT_FAQS;
    }

    return sendSuccess(res, { data: { faqs } });
  })
);

router.get(
  '/stats',
  asyncHandler(async (_req, res) => {
    const redis = getRedis();
    const cacheKey = 'public:stats';
    const cached = await redis.get(cacheKey);
    if (cached) {
      return sendSuccess(res, { data: JSON.parse(cached) });
    }

    const verifiedDoctors = await DoctorProfile.countDocuments({ verificationStatus: 'approved' });
    let completedConsultations = 0;
    if (mongoose.connection.models.Appointment) {
      completedConsultations = await mongoose.connection.models.Appointment.countDocuments({
        status: 'completed',
      });
    }

    const stats = {
      verifiedDoctors,
      specializations: Object.keys(specializationData).length,
      completedConsultations,
    };

    await redis.set(cacheKey, JSON.stringify(stats), 'EX', 60);
    return sendSuccess(res, { data: stats });
  })
);

router.post(
  '/contact',
  contactRateLimiter,
  validate(contactSchema),
  asyncHandler(async (req, res) => {
    const saved = await ContactMessage.create(req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Thank you for reaching out. Our team will respond shortly.',
      data: { id: saved._id },
    });
  })
);

export default router;
