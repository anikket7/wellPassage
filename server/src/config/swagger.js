import swaggerJsdoc from 'swagger-jsdoc';
import env, { APP_NAME } from './env.js';

const options = {
  definition: {
    openapi: '3.0.3',
    info: {
      title: `${APP_NAME} API`,
      version: '1.0.0',
      description:
        'AI-Powered Remote Healthcare Platform for Specialist Access and Intelligent Medical Record Summarization.',
    },
    servers: [
      {
        url: `http://localhost:${env.PORT}`,
        description: 'Local server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
  },
  apis: ['./src/routes/*.js'],
};

export const swaggerSpec = swaggerJsdoc(options);
export default swaggerSpec;
