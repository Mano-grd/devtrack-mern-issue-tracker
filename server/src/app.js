import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env, getAllowedOrigins } from './config/env.js';
import { buildHelmetOptions } from './config/security.js';
import { createApiLimiter, createAuthLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import issueRoutes from './routes/issueRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import notFound from './middleware/notFound.js';
import errorHandler, { AppError } from './middleware/errorHandler.js';

function buildCorsOptionsDelegate(req, callback) {
  const originHeader = req.get('origin');
  // Allow non-browser or headerless same-origin GET requests
  if (!originHeader) {
    return callback(null, { origin: false });
  }

  const allowedOrigins = getAllowedOrigins();
  if (allowedOrigins.includes(originHeader)) {
    return callback(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    });
  }

  // Allow strictly same-origin requests behind TLS reverse proxies (e.g. AI Studio Dev & Shared App URLs)
  const host = req.get('host');
  const forwardedProto = (req.get('x-forwarded-proto') || req.protocol || 'http')
    .split(',')[0]
    .trim();
  const requestOrigin = host ? `${forwardedProto}://${host}` : '';

  if (requestOrigin && originHeader === requestOrigin) {
    return callback(null, {
      origin: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
      credentials: false,
    });
  }

  return callback(new AppError('Origin not allowed by CORS policy', 403));
}

export function createApiRouter({
  apiLimiter = createApiLimiter(),
  authLimiter = createAuthLimiter(),
} = {}) {
  const apiRouter = express.Router();

  apiRouter.use(cors(buildCorsOptionsDelegate));
  apiRouter.use(express.json({ limit: '256kb' }));
  apiRouter.use(express.urlencoded({ extended: false }));

  if (env.nodeEnv !== 'test') {
    apiRouter.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
  }

  apiRouter.use('/health', healthRoutes);

  if (apiLimiter) {
    apiRouter.use(apiLimiter);
  }

  apiRouter.use('/auth', authLimiter ? [authLimiter, authRoutes] : authRoutes);
  apiRouter.use('/users', userRoutes);
  apiRouter.use('/dashboard', dashboardRoutes);
  apiRouter.use('/issues', issueRoutes);

  apiRouter.use(notFound);
  apiRouter.use(errorHandler);

  return apiRouter;
}

export function createApp(options = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet(buildHelmetOptions()));

  app.use('/api', createApiRouter(options));

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

export default createApp;
