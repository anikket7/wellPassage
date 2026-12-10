import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import env from './env.js';
import logger from './logger.js';

let ioInstance = null;

const LAN_ORIGIN_REGEX =
  /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/;

export function initSocket(httpServer) {
  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (
          !origin ||
          origin === env.CLIENT_URL ||
          origin === 'http://localhost:5173' ||
          origin === 'http://127.0.0.1:5173' ||
          (env.NODE_ENV !== 'production' && LAN_ORIGIN_REGEX.test(origin))
        ) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    },
  });

  ioInstance.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }
    try {
      const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
      socket.user = { id: payload.sub, role: payload.role };
      return next();
    } catch {
      return next(new Error('Invalid token'));
    }
  });

  ioInstance.on('connection', (socket) => {
    const userRoom = `user:${socket.user.id}`;
    socket.join(userRoom);

    socket.on('room:join', ({ roomId }) => {
      if (!roomId) return;
      socket.join(`consult:${roomId}`);
      socket.to(`consult:${roomId}`).emit('room:presence', {
        userId: socket.user.id,
        role: socket.user.role,
        status: 'joined',
        at: new Date().toISOString(),
      });
    });

    socket.on('room:leave', ({ roomId }) => {
      if (!roomId) return;
      socket.leave(`consult:${roomId}`);
      socket.to(`consult:${roomId}`).emit('room:presence', {
        userId: socket.user.id,
        role: socket.user.role,
        status: 'left',
        at: new Date().toISOString(),
      });
    });

    socket.on('room:chat', ({ roomId, text }) => {
      if (!roomId || !text?.trim()) return;
      ioInstance.to(`consult:${roomId}`).emit('room:chat', {
        senderId: socket.user.id,
        senderRole: socket.user.role,
        text: text.trim().slice(0, 1000),
        at: new Date().toISOString(),
      });
    });
  });

  logger.info('Socket.io initialized');
  return ioInstance;
}

export function getIO() {
  return ioInstance;
}
