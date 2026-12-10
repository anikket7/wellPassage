import ApiError from '../utils/ApiError.js';
import DoctorProfile from '../models/DoctorProfile.js';
import asyncHandler from '../utils/asyncHandler.js';

export function requireRole(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ApiError(403, 'Insufficient permissions'));
    }
    return next();
  };
}

export const requireApprovedDoctor = asyncHandler(async (req, _res, next) => {
  if (!req.user || req.user.role !== 'doctor') {
    throw new ApiError(403, 'Doctor access required');
  }
  const profile = await DoctorProfile.findOne({ user: req.user._id });
  if (!profile || profile.verificationStatus !== 'approved') {
    throw new ApiError(403, 'Doctor account is pending verification or not approved');
  }
  req.doctorProfile = profile;
  next();
});
