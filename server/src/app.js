import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import hpp from 'hpp';
import mongoSanitize from 'express-mongo-sanitize';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import swaggerUi from 'swagger-ui-express';

import env, { APP_NAME } from './config/env.js';
import { httpLogger } from './config/logger.js';
import { isDBReady } from './config/db.js';
import { isRedisReady } from './config/redis.js';
import swaggerSpec from './config/swagger.js';
import { requestIdMiddleware } from './middlewares/requestId.middleware.js';
import { apiRateLimiter } from './middlewares/rateLimit.middleware.js';
import { notFoundHandler, errorHandler } from './middlewares/error.middleware.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import patientRoutes from './routes/patient.routes.js';
import vitalRoutes from './routes/vital.routes.js';
import recordRoutes from './routes/record.routes.js';
import consentRoutes from './routes/consent.routes.js';
import doctorRoutes from './routes/doctor.routes.js';
import appointmentRoutes from './routes/appointment.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import summaryRoutes from './routes/summary.routes.js';
import consultationRoutes from './routes/consultation.routes.js';
import prescriptionRoutes from './routes/prescription.routes.js';
import reviewRoutes from './routes/review.routes.js';
import adminRoutes from './routes/admin.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(requestIdMiddleware);
  app.use(httpLogger);

  if (env.NODE_ENV === 'production') {
    app.use((req, res, next) => {
      if (req.headers['x-forwarded-proto'] && req.headers['x-forwarded-proto'] !== 'https') {
        return res.redirect(301, `https://${req.headers.host}${req.originalUrl}`);
      }
      return next();
    });
  }

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: [
            "'self'",
            "'unsafe-inline'",
            'https://meet.jit.si',
            'https://checkout.razorpay.com',
          ],
          frameSrc: [
            "'self'",
            'https://meet.jit.si',
            'https://api.razorpay.com',
            'https://checkout.razorpay.com',
          ],
          connectSrc: ["'self'", env.CLIENT_URL, 'https://meet.jit.si', 'https://api.razorpay.com'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https://res.cloudinary.com'],
        },
      },
    })
  );

  const allowedOrigins = [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  const isDevLanOrigin = (origin) =>
    env.NODE_ENV !== 'production' &&
    /^http:\/\/(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(
      origin
    );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || isDevLanOrigin(origin)) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(compression());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser());
  app.use(mongoSanitize());
  app.use(hpp());

  app.get('/health', (_req, res) => {
    res.json({
      success: true,
      service: APP_NAME,
      status: 'ok',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/ready', async (_req, res) => {
    const dbReady = isDBReady();
    const redisReady = await isRedisReady();
    const ready = dbReady && redisReady;
    res.status(ready ? 200 : 503).json({
      success: ready,
      db: dbReady ? 'connected' : 'disconnected',
      redis: redisReady ? 'ready' : 'unavailable',
    });
  });

  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));
  app.use('/api', apiRateLimiter);
  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/patients', patientRoutes);
  app.use('/api/vitals', vitalRoutes);
  app.use('/api/records', recordRoutes);
  app.use('/api/consents', consentRoutes);
  app.use('/api/doctors', doctorRoutes);
  app.use('/api/appointments', appointmentRoutes);
  app.use('/api/payments', paymentRoutes);
  app.use('/api/notifications', notificationRoutes);
  app.use('/api/summaries', summaryRoutes);
  app.use('/api/consultations', consultationRoutes);
  app.use('/api/prescriptions', prescriptionRoutes);
  app.use('/api/reviews', reviewRoutes);
  app.use('/api/admin', adminRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
