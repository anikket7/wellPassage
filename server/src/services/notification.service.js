import Notification from '../models/Notification.js';
import { getIO } from '../config/socket.js';
import { sendMail } from './email.service.js';
import { APP_NAME } from '../config/env.js';

export async function createNotification({ userId, type, title, body, link = '', email = null }) {
  const notif = await Notification.create({
    user: userId,
    type,
    title,
    body,
    link,
  });

  const io = getIO();
  if (io) {
    io.to(`user:${userId}`).emit('notification:new', notif);
  }

  if (email?.to) {
    await sendMail({
      to: email.to,
      subject: `${APP_NAME}: ${title}`,
      text: body,
      html: `<p>${body}</p>`,
      meta: { type },
    });
  }

  return notif;
}

export async function listNotifications(userId, limit = 30) {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: userId }).sort({ createdAt: -1 }).limit(limit).lean(),
    Notification.countDocuments({ user: userId, readAt: null }),
  ]);
  return { notifications, unreadCount };
}

export async function markAsRead(userId, notificationId) {
  return Notification.findOneAndUpdate(
    { _id: notificationId, user: userId },
    { $set: { readAt: new Date() } },
    { new: true }
  );
}

export async function markAllAsRead(userId) {
  await Notification.updateMany({ user: userId, readAt: null }, { $set: { readAt: new Date() } });
  return { updated: true };
}
