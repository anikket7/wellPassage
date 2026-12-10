import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import env from '../config/env.js';
import { getRedis } from '../config/redis.js';
import User from '../models/User.js';
import PatientProfile from '../models/PatientProfile.js';
import DoctorProfile from '../models/DoctorProfile.js';
import ApiError from '../utils/ApiError.js';
import { generateRandomToken, hashToken } from '../utils/crypto.js';
import {
  sendVerificationEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
} from './email.service.js';
import { logAudit } from './audit.service.js';

const BCRYPT_ROUNDS = 12;
const REFRESH_TTL_SECONDS = env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
    },
    env.JWT_ACCESS_SECRET,
    { expiresIn: env.ACCESS_TOKEN_TTL }
  );
}

async function issueRefreshToken(user, familyId = randomUUID()) {
  const jti = randomUUID();
  const refreshToken = jwt.sign(
    {
      sub: String(user._id),
      jti,
      familyId,
    },
    env.JWT_REFRESH_SECRET,
    { expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` }
  );

  const redis = getRedis();
  await redis.set(
    `refresh:${jti}`,
    JSON.stringify({
      userId: String(user._id),
      familyId,
      tokenHash: hashToken(refreshToken),
    }),
    'EX',
    REFRESH_TTL_SECONDS
  );

  return refreshToken;
}

export async function register({
  name,
  email,
  password,
  role = 'patient',
  phone = '',
  language = 'en',
  req,
}) {
  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const verifyToken = generateRandomToken(32);

  const user = await User.create({
    name,
    email: email.toLowerCase(),
    phone,
    passwordHash,
    role,
    language,
    emailVerified: false,
    emailVerifyTokenHash: hashToken(verifyToken),
    emailVerifyTokenExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  if (role === 'patient') {
    await PatientProfile.create({ user: user._id });
  } else if (role === 'doctor') {
    await DoctorProfile.create({ user: user._id, verificationStatus: 'pending' });
  }

  await sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: verifyToken,
  });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'AUTH_REGISTER',
    resourceType: 'User',
    resourceId: user._id,
    req,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
}

export async function verifyEmail({ token, req }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    emailVerifyTokenHash: tokenHash,
    emailVerifyTokenExpires: { $gt: new Date() },
  }).select('+emailVerifyTokenHash +emailVerifyTokenExpires');

  if (!user) {
    throw new ApiError(400, 'Verification link is invalid or has expired');
  }

  user.emailVerified = true;
  user.emailVerifyTokenHash = null;
  user.emailVerifyTokenExpires = null;
  await user.save();

  await sendWelcomeEmail({ to: user.email, name: user.name, role: user.role });

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'AUTH_EMAIL_VERIFIED',
    resourceType: 'User',
    resourceId: user._id,
    req,
  });

  return { user: user.toJSON() };
}

export async function resendVerification({ userId }) {
  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  if (user.emailVerified) {
    return { alreadyVerified: true };
  }

  const verifyToken = generateRandomToken(32);
  user.emailVerifyTokenHash = hashToken(verifyToken);
  user.emailVerifyTokenExpires = new Date(Date.now() + 24 * 60 * 60 * 1000);
  await user.save();

  await sendVerificationEmail({
    to: user.email,
    name: user.name,
    token: verifyToken,
  });

  return { sent: true };
}

export async function login({ email, password, req }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  if (!user) {
    await logAudit({
      actorRole: 'anonymous',
      action: 'AUTH_LOGIN_FAILED',
      resourceType: 'User',
      req,
      meta: { email: email.toLowerCase(), reason: 'user_not_found' },
    });
    throw new ApiError(401, 'Invalid email or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account has been deactivated. Contact support.');
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    await logAudit({
      actor: user._id,
      actorRole: user.role,
      action: 'AUTH_LOGIN_FAILED',
      resourceType: 'User',
      resourceId: user._id,
      req,
      meta: { reason: 'wrong_password' },
    });
    throw new ApiError(401, 'Invalid email or password');
  }

  user.lastLoginAt = new Date();
  await user.save();

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'AUTH_LOGIN',
    resourceType: 'User',
    resourceId: user._id,
    req,
  });

  const accessToken = signAccessToken(user);
  const refreshToken = await issueRefreshToken(user);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken,
  };
}

export async function refreshSession({ refreshToken }) {
  if (!refreshToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let payload;
  try {
    payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
  } catch {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const redis = getRedis();
  const key = `refresh:${payload.jti}`;
  const storedRaw = await redis.get(key);

  if (!storedRaw) {
    throw new ApiError(401, 'Refresh session revoked or expired');
  }

  const stored = JSON.parse(storedRaw);
  if (stored.tokenHash !== hashToken(refreshToken) || stored.userId !== payload.sub) {
    await redis.del(key);
    throw new ApiError(401, 'Refresh token mismatch');
  }

  // Rotate: delete old token immediately
  await redis.del(key);

  const user = await User.findById(payload.sub);
  if (!user || !user.isActive) {
    throw new ApiError(401, 'Account unavailable');
  }

  const accessToken = signAccessToken(user);
  const nextRefreshToken = await issueRefreshToken(user, stored.familyId);

  return {
    user: user.toJSON(),
    accessToken,
    refreshToken: nextRefreshToken,
  };
}

export async function logout({ refreshToken }) {
  if (!refreshToken) return;
  try {
    const payload = jwt.verify(refreshToken, env.JWT_REFRESH_SECRET);
    const redis = getRedis();
    await redis.del(`refresh:${payload.jti}`);
  } catch {
    // Ignore expired or invalid token during logout
  }
}

export async function forgotPassword({ email }) {
  const user = await User.findOne({ email: email.toLowerCase() });
  if (!user) {
    return { sent: true };
  }

  const resetToken = generateRandomToken(32);
  user.resetTokenHash = hashToken(resetToken);
  user.resetTokenExpires = new Date(Date.now() + 60 * 60 * 1000);
  await user.save();

  await sendPasswordResetEmail({
    to: user.email,
    name: user.name,
    token: resetToken,
  });

  return { sent: true };
}

export async function resetPassword({ token, newPassword, req }) {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetTokenHash: tokenHash,
    resetTokenExpires: { $gt: new Date() },
  }).select('+resetTokenHash +resetTokenExpires +passwordHash');

  if (!user) {
    throw new ApiError(400, 'Password reset link is invalid or has expired');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  user.resetTokenHash = null;
  user.resetTokenExpires = null;
  await user.save();

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'AUTH_PASSWORD_RESET',
    resourceType: 'User',
    resourceId: user._id,
    req,
  });

  return { reset: true };
}

export async function changePassword({ userId, currentPassword, newPassword, req }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  const matches = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!matches) {
    throw new ApiError(400, 'Current password is incorrect');
  }

  user.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  await user.save();

  await logAudit({
    actor: user._id,
    actorRole: user.role,
    action: 'AUTH_PASSWORD_CHANGED',
    resourceType: 'User',
    resourceId: user._id,
    req,
  });

  return { changed: true };
}
