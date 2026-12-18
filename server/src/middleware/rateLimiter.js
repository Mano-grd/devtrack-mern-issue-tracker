import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env.js';

export function createRateLimiter({
  windowMs = 15 * 60 * 1000,
  max = 300,
  message = 'Too many requests, please try again later.',
  skip,
} = {}) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip,
    handler(_req, res) {
      res.status(429).json({
        success: false,
        code: 'RATE_LIMITED',
        error: message,
      });
    },
  });
}

export function createApiLimiter(options = {}) {
  const isTest = env.nodeEnv === 'test';
  return createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 1000 : 300,
    message: 'API rate limit exceeded. Please wait before sending more requests.',
    ...options,
  });
}

export function createAuthLimiter(options = {}) {
  const isTest = env.nodeEnv === 'test';
  return createRateLimiter({
    windowMs: 15 * 60 * 1000,
    max: isTest ? 1000 : 25,
    skip: (req) => req.method === 'GET',
    message:
      'Too many authentication attempts. Please wait a few minutes and try again.',
    ...options,
  });
}
