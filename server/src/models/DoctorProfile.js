import mongoose from 'mongoose';

const availabilitySlotSchema = new mongoose.Schema(
  {
    dayOfWeek: { type: Number, min: 0, max: 6, required: true },
    startTime: { type: String, required: true },
    endTime: { type: String, required: true },
    slotMinutes: { type: Number, min: 10, max: 120, default: 20 },
  },
  { _id: false }
);

const timeOffSchema = new mongoose.Schema(
  {
    from: { type: Date, required: true },
    to: { type: Date, required: true },
    reason: { type: String, trim: true, default: '' },
  },
  { _id: true }
);

const doctorProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    specialization: { type: String, trim: true, default: 'General Medicine', index: true },
    subSpecialties: [{ type: String, trim: true }],
    licenseNumber: { type: String, trim: true, default: '' },
    registrationCouncil: { type: String, trim: true, default: '' },
    experienceYears: { type: Number, min: 0, max: 80, default: 0 },
    qualifications: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],
    consultationFee: { type: Number, min: 0, default: 500, index: true },
    bio: { type: String, trim: true, maxlength: 2000, default: '' },
    hospitalAffiliation: { type: String, trim: true, default: '' },
    verificationStatus: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
      index: true,
    },
    rejectionReason: { type: String, trim: true, default: '' },
    documents: [
      {
        title: { type: String, trim: true, default: 'License Document' },
        url: { type: String, required: true },
        publicId: { type: String, default: '' },
      },
    ],
    availability: [availabilitySlotSchema],
    timeOff: [timeOffSchema],
    ratingAvg: { type: Number, min: 0, max: 5, default: 0 },
    ratingCount: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

export const DoctorProfile = mongoose.model('DoctorProfile', doctorProfileSchema);
export default DoctorProfile;
