import crypto from 'node:crypto';
import Razorpay from 'razorpay';
import env from '../config/env.js';
import Appointment from '../models/Appointment.js';
import Payment from '../models/Payment.js';
import ApiError from '../utils/ApiError.js';
import { logAudit } from './audit.service.js';

function getRazorpayClient() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return new Razorpay({
    key_id: env.RAZORPAY_KEY_ID,
    key_secret: env.RAZORPAY_KEY_SECRET,
  });
}

export async function createOrder({ appointmentId, patientId, req = null }) {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (String(appointment.patient) !== String(patientId)) {
    throw new ApiError(403, 'You do not own this appointment');
  }
  if (appointment.status === 'cancelled') {
    throw new ApiError(400, 'Cannot pay for a cancelled appointment');
  }
  if (appointment.paymentStatus === 'paid') {
    throw new ApiError(400, 'Appointment is already paid');
  }

  const provider = env.PAYMENT_PROVIDER === 'razorpay' && env.RAZORPAY_KEY_ID ? 'razorpay' : 'mock';
  let providerOrderId = `mock_order_${crypto.randomBytes(6).toString('hex')}`;

  if (provider === 'razorpay') {
    const rzp = getRazorpayClient();
    const order = await rzp.orders.create({
      amount: Math.round(appointment.fee * 100),
      currency: 'INR',
      receipt: String(appointment._id),
    });
    providerOrderId = order.id;
  }

  const payment = await Payment.create({
    appointment: appointment._id,
    patient: patientId,
    amount: appointment.fee,
    currency: 'INR',
    provider,
    providerOrderId,
    status: 'created',
  });

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'PAYMENT_ORDER_CREATED',
    resourceType: 'Payment',
    resourceId: payment._id,
    patient: patientId,
    req,
    meta: { amount: payment.amount, provider },
  });

  return {
    payment,
    orderId: providerOrderId,
    amount: appointment.fee,
    currency: 'INR',
    provider,
    keyId: provider === 'razorpay' ? env.RAZORPAY_KEY_ID : 'mock_key',
  };
}

export async function verifyPayment({
  appointmentId,
  patientId,
  orderId,
  paymentId,
  signature = '',
  req = null,
}) {
  const payment = await Payment.findOne({
    appointment: appointmentId,
    patient: patientId,
    providerOrderId: orderId,
  });
  if (!payment) throw new ApiError(404, 'Payment order not found');

  if (payment.provider === 'razorpay') {
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');
    if (expected !== signature) {
      payment.status = 'failed';
      await payment.save();
      throw new ApiError(400, 'Invalid Razorpay payment signature');
    }
  }

  payment.providerPaymentId = paymentId || `mock_pay_${crypto.randomBytes(6).toString('hex')}`;
  payment.status = 'paid';
  await payment.save();

  const appointment = await Appointment.findByIdAndUpdate(
    appointmentId,
    { $set: { paymentStatus: 'paid', paymentId: payment._id } },
    { new: true }
  );

  await logAudit({
    actor: patientId,
    actorRole: 'patient',
    action: 'PAYMENT_VERIFIED',
    resourceType: 'Payment',
    resourceId: payment._id,
    patient: patientId,
    req,
    meta: { appointmentId: String(appointmentId), amount: payment.amount },
  });

  return { payment, appointment };
}

export async function handleWebhook({ rawBody, signature }) {
  if (env.PAYMENT_PROVIDER === 'razorpay' && env.RAZORPAY_KEY_SECRET && signature) {
    const expected = crypto
      .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
      .update(rawBody)
      .digest('hex');
    if (expected !== signature) {
      throw new ApiError(400, 'Invalid webhook signature');
    }
  }
  return { received: true };
}

export async function refundPayment({ appointment, actorId, actorRole, req = null }) {
  if (appointment.paymentStatus !== 'paid' || !appointment.paymentId) {
    return null;
  }

  const payment = await Payment.findById(appointment.paymentId);
  if (!payment || payment.status !== 'paid') return null;

  if (payment.provider === 'razorpay' && payment.providerPaymentId) {
    const rzp = getRazorpayClient();
    if (rzp) {
      await rzp.payments.refund(payment.providerPaymentId, {
        amount: Math.round(payment.amount * 100),
      });
    }
  }

  payment.status = 'refunded';
  payment.refundedAt = new Date();
  await payment.save();

  appointment.paymentStatus = 'refunded';
  await appointment.save();

  await logAudit({
    actor: actorId,
    actorRole,
    action: 'PAYMENT_REFUNDED',
    resourceType: 'Payment',
    resourceId: payment._id,
    patient: appointment.patient,
    req,
    meta: { appointmentId: String(appointment._id), amount: payment.amount },
  });

  return payment;
}
