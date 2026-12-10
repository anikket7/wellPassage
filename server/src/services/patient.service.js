import mongoose from 'mongoose';
import User from '../models/User.js';
import PatientProfile from '../models/PatientProfile.js';
import MedicalRecord from '../models/MedicalRecord.js';
import Vital from '../models/Vital.js';
import Consent from '../models/Consent.js';
import ApiError from '../utils/ApiError.js';

export async function getOrCreateProfile(userId) {
  let profile = await PatientProfile.findOne({ user: userId });
  if (!profile) {
    profile = await PatientProfile.create({ user: userId });
  }
  const user = await User.findById(userId).select(
    'name email phone language avatarUrl emailVerified'
  );
  return { user, profile };
}

export async function updateProfile(userId, payload) {
  const { name, phone, language, ...profileFields } = payload;

  if (name !== undefined || phone !== undefined || language !== undefined) {
    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (phone !== undefined) userUpdate.phone = phone;
    if (language !== undefined) userUpdate.language = language;
    await User.findByIdAndUpdate(userId, userUpdate, { runValidators: true });
  }

  const profile = await PatientProfile.findOneAndUpdate(
    { user: userId },
    { $set: profileFields },
    { new: true, upsert: true, runValidators: true }
  );

  const user = await User.findById(userId).select(
    'name email phone language avatarUrl emailVerified'
  );
  return { user, profile };
}

export async function addFamilyMember(userId, memberData) {
  const profile = await PatientProfile.findOneAndUpdate(
    { user: userId },
    { $push: { familyMembers: memberData } },
    { new: true, upsert: true, runValidators: true }
  );
  return profile.familyMembers;
}

export async function updateFamilyMember(userId, memberId, memberData) {
  const profile = await PatientProfile.findOne({ user: userId });
  if (!profile) throw new ApiError(404, 'Patient profile not found');

  const member = profile.familyMembers.id(memberId);
  if (!member) throw new ApiError(404, 'Family member not found');

  Object.assign(member, memberData);
  await profile.save();
  return profile.familyMembers;
}

export async function deleteFamilyMember(userId, memberId) {
  const profile = await PatientProfile.findOne({ user: userId });
  if (!profile) throw new ApiError(404, 'Patient profile not found');

  const member = profile.familyMembers.id(memberId);
  if (!member) throw new ApiError(404, 'Family member not found');

  member.deleteOne();
  await profile.save();
  return profile.familyMembers;
}

export async function getPatientDashboard(userId) {
  const now = new Date();
  const [recordsCount, recentRecords, activeConsentsCount, latestVitals] = await Promise.all([
    MedicalRecord.countDocuments({ patient: userId }),
    MedicalRecord.find({ patient: userId })
      .sort({ recordDate: -1, createdAt: -1 })
      .limit(4)
      .select('title type recordDate processingStatus tags')
      .lean(),
    Consent.countDocuments({
      patient: userId,
      revokedAt: null,
      expiresAt: { $gt: now },
    }),
    Vital.aggregate([
      { $match: { patient: new mongoose.Types.ObjectId(userId) } },
      { $sort: { measuredAt: -1 } },
      {
        $group: {
          _id: '$type',
          latest: { $first: '$$ROOT' },
        },
      },
    ]),
  ]);

  let nextAppointment = null;
  let upcomingCount = 0;
  if (mongoose.connection.models.Appointment) {
    const Appointment = mongoose.connection.models.Appointment;
    const [nextAppt, upCount] = await Promise.all([
      Appointment.findOne({
        patient: userId,
        status: { $in: ['pending', 'confirmed'] },
        slotStart: { $gte: new Date(Date.now() - 30 * 60 * 1000) },
      })
        .sort({ slotStart: 1 })
        .populate('doctor', 'name email')
        .lean(),
      Appointment.countDocuments({
        patient: userId,
        status: { $in: ['pending', 'confirmed'] },
      }),
    ]);
    nextAppointment = nextAppt;
    upcomingCount = upCount;
  }

  return {
    counts: {
      records: recordsCount,
      activeConsents: activeConsentsCount,
      upcomingAppointments: upcomingCount,
    },
    nextAppointment,
    recentRecords,
    latestVitals: latestVitals.map((v) => v.latest),
  };
}
