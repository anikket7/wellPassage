import env from '../config/env.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as authService from '../services/auth.service.js';

const REFRESH_COOKIE_NAME = 'sehatsetu_rt';

function setRefreshCookie(res, token) {
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
    path: '/api/auth',
  });
}

function clearRefreshCookie(res) {
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    sameSite: env.NODE_ENV === 'production' ? 'strict' : 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
  });
}

export async function register(req, res) {
  const result = await authService.register({ ...req.body, req });
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created. Please check your email to verify your address.',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
}

export async function login(req, res) {
  const result = await authService.login({ ...req.body, req });
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, {
    message: 'Logged in successfully',
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
}

export async function refresh(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  const result = await authService.refreshSession({ refreshToken: token });
  setRefreshCookie(res, result.refreshToken);
  return sendSuccess(res, {
    data: {
      user: result.user,
      accessToken: result.accessToken,
    },
  });
}

export async function logout(req, res) {
  const token = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logout({ refreshToken: token });
  clearRefreshCookie(res);
  return sendSuccess(res, { message: 'Logged out successfully' });
}

export async function getMe(req, res) {
  return sendSuccess(res, {
    data: { user: req.user.toJSON() },
  });
}

export async function verifyEmail(req, res) {
  const result = await authService.verifyEmail({ token: req.body.token, req });
  return sendSuccess(res, {
    message: 'Email verified successfully',
    data: result,
  });
}

export async function resendVerification(req, res) {
  const result = await authService.resendVerification({ userId: req.user._id });
  return sendSuccess(res, {
    message: result.alreadyVerified ? 'Email is already verified' : 'Verification email sent',
    data: result,
  });
}

export async function forgotPassword(req, res) {
  await authService.forgotPassword({ email: req.body.email });
  return sendSuccess(res, {
    message: 'If an account exists for that email, a password reset link has been sent.',
  });
}

export async function resetPassword(req, res) {
  await authService.resetPassword({
    token: req.body.token,
    newPassword: req.body.newPassword,
    req,
  });
  return sendSuccess(res, {
    message: 'Password has been reset successfully. You can now log in.',
  });
}

export async function changePassword(req, res) {
  await authService.changePassword({
    userId: req.user._id,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
    req,
  });
  return sendSuccess(res, {
    message: 'Password updated successfully',
  });
}
