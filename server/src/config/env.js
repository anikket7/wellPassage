import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';
const isDev = !process.env.NODE_ENV || process.env.NODE_ENV === 'development';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  APP_NAME: z.string().min(1).default('WellPassage'),
  CLIENT_URL: z.string().url().default('http://localhost:5173'),
  MONGO_URI: isTest
    ? z.string().default('mongodb://127.0.0.1:27017/sehatsetu_test')
    : z.string().min(1, 'MONGO_URI is required'),
  REDIS_URL: z.string().default(isTest ? 'memory' : 'redis://localhost:6379'),
  JWT_ACCESS_SECRET: z
    .string()
    .min(16, 'JWT_ACCESS_SECRET must be at least 16 characters')
    .default(isTest ? 'test-access-secret-key-min-16-chars' : ''),
  JWT_REFRESH_SECRET: z
    .string()
    .min(16, 'JWT_REFRESH_SECRET must be at least 16 characters')
    .default(isTest ? 'test-refresh-secret-key-min-16-chars' : ''),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(7),
  STORAGE_DRIVER: z.enum(['local', 'cloudinary']).default('local'),
  CLOUDINARY_CLOUD_NAME: z.string().optional().default(''),
  CLOUDINARY_API_KEY: z.string().optional().default(''),
  CLOUDINARY_API_SECRET: z.string().optional().default(''),
  LLM_PROVIDER: z.enum(['gemini', 'mock']).default('gemini'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().default('gemini-1.5-flash'),
  GEMINI_EMBEDDING_MODEL: z.string().default('text-embedding-004'),
  EMBEDDING_DIMENSIONS: z.coerce.number().int().positive().default(768),
  MAX_UPLOAD_MB: z.coerce.number().positive().default(10),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASS: z.string().optional().default(''),
  EMAIL_FROM: z.string().default('WellPassage <no-reply@wellpassage.example>'),
  PAYMENT_PROVIDER: z.enum(['mock', 'razorpay']).default('mock'),
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  SENTRY_DSN: z.string().optional().default(''),
});

const rawEnv = {
  ...process.env,
  ...(isDev && !process.env.MONGO_URI ? { MONGO_URI: 'mongodb://127.0.0.1:27017/sehatsetu' } : {}),
  ...(isDev && !process.env.JWT_ACCESS_SECRET
    ? { JWT_ACCESS_SECRET: 'dev-only-access-secret-change-me-32' }
    : {}),
  ...(isDev && !process.env.JWT_REFRESH_SECRET
    ? { JWT_REFRESH_SECRET: 'dev-only-refresh-secret-change-me-32' }
    : {}),
};

const parsed = envSchema.safeParse(rawEnv);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
    .join('\n');
  console.error(`Environment validation failed:\n${details}`);
  process.exit(1);
}

export const env = Object.freeze(parsed.data);
export const APP_NAME = env.APP_NAME;
export default env;
