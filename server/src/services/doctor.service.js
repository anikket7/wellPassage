import DoctorProfile from '../models/DoctorProfile.js';
import User from '../models/User.js';
import Appointment from '../models/Appointment.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import { uploadFile } from './storage.service.js';

function parseHHMM(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

export async function searchDoctors(query = {}) {
  const {
    specialization,
    language,
    maxFee,
    minRating,
    q,
    sort = 'rating',
    page = 1,
    limit = 12,
  } = query;

  const activeDoctorIds = await User.find({ role: 'doctor', isActive: true }).distinct('_id');
  const filter = {
    verificationStatus: 'approved',
    user: { $in: activeDoctorIds },
  };
  if (specialization) filter.specialization = new RegExp(`^${specialization}$`, 'i');
  if (language) filter.languages = new RegExp(language, 'i');
  if (maxFee !== undefined && maxFee !== '') filter.consultationFee = { $lte: Number(maxFee) };
  if (minRating !== undefined && minRating !== '') filter.ratingAvg = { $gte: Number(minRating) };

  if (q && q.trim()) {
    const regex = new RegExp(q.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    const matchingUsers = await User.find({ role: 'doctor', isActive: true, name: regex })
      .select('_id')
      .lean();
    const userFilterIds = matchingUsers.map((u) => u._id);
    filter.$or = [
      { user: { $in: userFilterIds } },
      { specialization: regex },
      { bio: regex },
      { hospitalAffiliation: regex },
    ];
  }

  const sortOption =
    sort === 'fee_asc'
      ? { consultationFee: 1 }
      : sort === 'fee_desc'
        ? { consultationFee: -1 }
        : sort === 'experience'
          ? { experienceYears: -1 }
          : { ratingAvg: -1, ratingCount: -1, experienceYears: -1, createdAt: -1 };

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));
  const skip = (pageNum - 1) * limitNum;

  const [doctors, total] = await Promise.all([
    DoctorProfile.find(filter)
      .populate('user', 'name email avatarUrl language isActive')
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    DoctorProfile.countDocuments(filter),
  ]);

  const activeDoctors = doctors.filter((d) => d.user && d.user.isActive !== false);

  return {
    doctors: activeDoctors,
    meta: {
      page: pageNum,
      limit: limitNum,
      total,
      pages: Math.ceil(total / limitNum),
    },
  };
}

export async function getDoctorPublicProfile(doctorId) {
  const profile = await DoctorProfile.findOne({
    $or: [{ user: doctorId }, { _id: doctorId }],
    verificationStatus: 'approved',
  })
    .populate('user', 'name email avatarUrl language')
    .lean();

  if (!profile) {
    throw new ApiError(404, 'Verified doctor not found');
  }
  return profile;
}

export async function getDoctorSlots(doctorUserId, dateStr) {
  const profile = await DoctorProfile.findOne({
    user: doctorUserId,
    verificationStatus: 'approved',
  }).lean();
  if (!profile) throw new ApiError(404, 'Verified doctor not found');

  const targetDate = dateStr ? new Date(`${dateStr}T00:00:00.000Z`) : new Date();
  if (Number.isNaN(targetDate.getTime())) {
    throw new ApiError(400, 'Invalid date format. Use YYYY-MM-DD');
  }

  const dayOfWeek = targetDate.getUTCDay();
  const blocks = (profile.availability || []).filter((a) => a.dayOfWeek === dayOfWeek);
  if (!blocks.length) return [];

  const dayStart = new Date(
    Date.UTC(
      targetDate.getUTCFullYear(),
      targetDate.getUTCMonth(),
      targetDate.getUTCDate(),
      0,
      0,
      0
    )
  );
  const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

  const booked = await Appointment.find({
    doctor: doctorUserId,
    status: { $ne: 'cancelled' },
    slotStart: { $gte: dayStart, $lt: dayEnd },
  })
    .select('slotStart slotEnd')
    .lean();

  const slots = [];
  const now = Date.now();

  for (const block of blocks) {
    const startMin = parseHHMM(block.startTime);
    const endMin = parseHHMM(block.endTime);
    const step = block.slotMinutes || 20;

    for (let m = startMin; m + step <= endMin; m += step) {
      const slotStart = new Date(dayStart.getTime() + m * 60 * 1000);
      const slotEnd = new Date(slotStart.getTime() + step * 60 * 1000);

      if (slotStart.getTime() <= now) continue;

      const inTimeOff = (profile.timeOff || []).some(
        (off) => slotStart < new Date(off.to) && slotEnd > new Date(off.from)
      );
      if (inTimeOff) continue;

      const isBooked = booked.some(
        (b) => slotStart < new Date(b.slotEnd) && slotEnd > new Date(b.slotStart)
      );
      if (isBooked) continue;

      slots.push({
        slotStart: slotStart.toISOString(),
        slotEnd: slotEnd.toISOString(),
      });
    }
  }

  return slots;
}

export async function getDoctorReviews(doctorUserId) {
  return Review.find({ doctor: doctorUserId })
    .populate('patient', 'name')
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
}

export async function getMyDoctorProfile(userId) {
  let profile = await DoctorProfile.findOne({ user: userId });
  if (!profile) {
    profile = await DoctorProfile.create({ user: userId });
  }
  const user = await User.findById(userId).select('name email phone language emailVerified');
  return { user, profile };
}

export async function updateMyDoctorProfile(userId, payload) {
  const { name, phone, language, ...doctorFields } = payload;
  if (name !== undefined || phone !== undefined || language !== undefined) {
    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (phone !== undefined) userUpdate.phone = phone;
    if (language !== undefined) userUpdate.language = language;
    await User.findByIdAndUpdate(userId, userUpdate, { runValidators: true });
  }

  const profile = await DoctorProfile.findOneAndUpdate(
    { user: userId },
    { $set: doctorFields },
    { new: true, upsert: true, runValidators: true }
  );
  const user = await User.findById(userId).select('name email phone language emailVerified');
  return { user, profile };
}

export async function uploadDoctorDocuments(userId, files = []) {
  if (!files.length) throw new ApiError(400, 'Please upload at least one license document');
  const uploadedDocs = [];
  for (const file of files) {
    const stored = await uploadFile({
      buffer: file.buffer,
      originalname: file.originalname,
      mimeType: file.mimetype,
      folder: `doctor-docs/${userId}`,
    });
    uploadedDocs.push({
      title: file.originalname,
      url: stored.fileUrl,
      publicId: stored.filePublicId,
    });
  }

  const profile = await DoctorProfile.findOneAndUpdate(
    { user: userId },
    { $push: { documents: { $each: uploadedDocs } } },
    { new: true }
  );
  return profile;
}

export async function updateAvailability(userId, availability = []) {
  const profile = await DoctorProfile.findOneAndUpdate(
    { user: userId },
    { $set: { availability } },
    { new: true, runValidators: true }
  );
  return profile;
}

export async function addTimeOff(userId, timeOff) {
  const profile = await DoctorProfile.findOneAndUpdate(
    { user: userId },
    { $push: { timeOff } },
    { new: true, runValidators: true }
  );
  return profile;
}

export async function removeTimeOff(userId, timeOffId) {
  const profile = await DoctorProfile.findOne({ user: userId });
  if (!profile) throw new ApiError(404, 'Doctor profile not found');
  const item = profile.timeOff.id(timeOffId);
  if (!item) throw new ApiError(404, 'Time-off entry not found');
  item.deleteOne();
  await profile.save();
  return profile;
}

export async function getDoctorDashboard(userId) {
  const profile = await DoctorProfile.findOne({ user: userId }).lean();
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0);
  const endOfDay = new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000);

  const [todayAppointments, pendingRequests, completedAppointments] = await Promise.all([
    Appointment.find({
      doctor: userId,
      status: { $in: ['confirmed', 'pending'] },
      slotStart: { $gte: startOfDay, $lt: endOfDay },
    })
      .populate('patient', 'name email')
      .sort({ slotStart: 1 })
      .lean(),
    Appointment.find({
      doctor: userId,
      status: 'pending',
    })
      .populate('patient', 'name email')
      .sort({ slotStart: 1 })
      .limit(10)
      .lean(),
    Appointment.find({
      doctor: userId,
      status: 'completed',
      paymentStatus: 'paid',
    })
      .select('fee slotStart')
      .lean(),
  ]);

  const totalEarnings = completedAppointments.reduce((acc, a) => acc + (a.fee || 0), 0);

  return {
    verificationStatus: profile?.verificationStatus || 'pending',
    rejectionReason: profile?.rejectionReason || '',
    todayAppointments,
    pendingRequests,
    stats: {
      todayCount: todayAppointments.length,
      pendingCount: pendingRequests.length,
      completedCount: completedAppointments.length,
      totalEarnings,
      ratingAvg: profile?.ratingAvg || 0,
      ratingCount: profile?.ratingCount || 0,
    },
  };
}
