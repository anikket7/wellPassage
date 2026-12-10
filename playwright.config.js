import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 30000,
  fullyParallel: false,
  workers: 1,
  use: {
    baseURL: 'http://localhost:5173',
    actionTimeout: 10000,
    trace: 'on-first-retry',
  },
  webServer: [
    {
      command: 'node src/server.js',
      cwd: './server',
      port: 5000,
      reuseExistingServer: true,
      env: {
        NODE_ENV: 'development',
        PORT: '5000',
        CLIENT_URL: 'http://localhost:5173',
        MONGO_URI: 'mongodb://127.0.0.1:27017/sehatsetu_e2e',
        REDIS_URL: 'memory',
        LLM_PROVIDER: 'mock',
        PAYMENT_PROVIDER: 'mock',
        JWT_ACCESS_SECRET: 'e2e-access-secret-key-min-32-chars',
        JWT_REFRESH_SECRET: 'e2e-refresh-secret-key-min-32-chars',
      },
    },
    {
      command: 'npm --prefix client run dev -- --port 5173',
      port: 5173,
      reuseExistingServer: true,
    },
  ],
});
