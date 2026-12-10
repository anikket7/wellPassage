import { Router } from 'express';
import { z } from 'zod';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { validate } from '../middlewares/validate.middleware.js';
import { authenticate } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/rbac.middleware.js';
import * as patientService from '../services/patient.service.js';
import { exportPatientData, deleteAndAnonymizePatientAccount } from '../services/admin.service.js';

const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().max(20).optional(),
    language: z.enum(['en', 'hi', 'pa']).optional(),
    dob: z.string().optional().nullable(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say', '']).optional(),
    bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', '']).optional(),
    heightCm: z.coerce.number().min(0).max(300).optional().nullable(),
    weightKg: z.coerce.number().min(0).max(500).optional().nullable(),
    allergies: z.array(z.string().trim()).optional(),
    chronicConditions: z.array(z.string().trim()).optional(),
    currentMedicationsSelfReported: z.array(z.string().trim()).optional(),
    abhaNumber: z.string().trim().max(30).optional(),
    emergencyContact: z
      .object({
        name: z.string().trim().optional().default(''),
        phone: z.string().trim().optional().default(''),
        relation: z.string().trim().optional().default(''),
      })
      .optional(),
    address: z
      .object({
        line: z.string().trim().optional().default(''),
        city: z.string().trim().optional().default(''),
        state: z.string().trim().optional().default(''),
        pincode: z.string().trim().optional().default(''),
      })
      .optional(),
  }),
});

const familyMemberSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    relation: z.string().trim().min(2).max(60),
    dob: z.string().optional().nullable(),
    gender: z.enum(['male', 'female', 'other', 'prefer_not_to_say']).optional().default('other'),
  }),
});

const router = Router();
router.use(authenticate, requireRole('patient'));

router.get(
  '/me/profile',
  asyncHandler(async (req, res) => {
    const data = await patientService.getOrCreateProfile(req.user._id);
    return sendSuccess(res, { data });
  })
);

router.put(
  '/me/profile',
  validate(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const data = await patientService.updateProfile(req.user._id, req.body);
    return sendSuccess(res, { message: 'Profile updated', data });
  })
);

router.post(
  '/me/family-members',
  validate(familyMemberSchema),
  asyncHandler(async (req, res) => {
    const familyMembers = await patientService.addFamilyMember(req.user._id, req.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Family member added',
      data: { familyMembers },
    });
  })
);

router.put(
  '/me/family-members/:memberId',
  validate(familyMemberSchema),
  asyncHandler(async (req, res) => {
    const familyMembers = await patientService.updateFamilyMember(
      req.user._id,
      req.params.memberId,
      req.body
    );
    return sendSuccess(res, { message: 'Family member updated', data: { familyMembers } });
  })
);

router.delete(
  '/me/family-members/:memberId',
  asyncHandler(async (req, res) => {
    const familyMembers = await patientService.deleteFamilyMember(
      req.user._id,
      req.params.memberId
    );
    return sendSuccess(res, { message: 'Family member removed', data: { familyMembers } });
  })
);

router.get(
  '/me/dashboard',
  asyncHandler(async (req, res) => {
    const data = await patientService.getPatientDashboard(req.user._id);
    return sendSuccess(res, { data });
  })
);

router.get(
  '/me/export',
  asyncHandler(async (req, res) => {
    const bundle = await exportPatientData({ patientId: req.user._id, req });
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="wellpassage-my-data.json"');
    return res.send(JSON.stringify(bundle, null, 2));
  })
);

router.delete(
  '/me/account',
  asyncHandler(async (req, res) => {
    await deleteAndAnonymizePatientAccount({ patientId: req.user._id, req });
    return sendSuccess(res, { message: 'Account anonymized and files removed' });
  })
);

export default router;
