import Review from '../models/Review.js';
import Appointment from '../models/Appointment.js';
import DoctorProfile from '../models/DoctorProfile.js';
import ApiError from '../utils/ApiError.js';

export async function createReview({ patientId, appointmentId, rating, comment = '' }) {
  const appt = await Appointment.findById(appointmentId);
  if (!appt) throw new ApiError(404, 'Appointment not found');
  if (String(appt.patient) !== String(patientId)) {
    throw new ApiError(403, 'You can only review your own appointments');
  }
  if (appt.status !== 'completed') {
    throw new ApiError(400, 'Reviews can only be submitted after consultation completion');
  }

  const existing = await Review.findOne({ appointment: appt._id });
  if (existing) {
    throw new ApiError(409, 'You have already reviewed this consultation');
  }

  const review = await Review.create({
    appointment: appt._id,
    patient: patientId,
    doctor: appt.doctor,
    rating,
    comment,
  });

  const stats = await Review.aggregate([
    { $match: { doctor: appt.doctor } },
    {
      $group: {
        _id: '$doctor',
        avg: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats[0]) {
    await DoctorProfile.updateOne(
      { user: appt.doctor },
      {
        $set: {
          ratingAvg: Number(stats[0].avg.toFixed(2)),
          ratingCount: stats[0].count,
        },
      }
    );
  }

  return review;
}

export async function listDoctorReviews(doctorId) {
  return Review.find({ doctor: doctorId })
    .populate('patient', 'name')
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
}
