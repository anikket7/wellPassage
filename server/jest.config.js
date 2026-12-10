export default {
  testEnvironment: 'node',
  transform: {},
  testMatch: ['**/src/tests/**/*.test.js'],
  setupFilesAfterEnv: ['<rootDir>/src/tests/setup.js'],
  collectCoverageFrom: ['src/services/**/*.js', 'src/middlewares/**/*.js', 'src/utils/**/*.js'],
  testTimeout: 30000,
};
