import { env } from '../config/env.js';

export class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.name = 'AppError';
  }
}

export default function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let details = err.details || undefined;
  let code = err.code && typeof err.code === 'string' ? err.code : undefined;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    const validationErrors = Object.values(err.errors || {}).map(
      (e) => e.message
    );
    message = validationErrors[0] || 'Validation failed';
    details = validationErrors;
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid value for ${err.path || 'identifier'}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate record conflict';
    code = undefined;
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON request payload';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Authentication token has expired';
  } else if (err.name === 'JsonWebTokenError' || err.name === 'NotBeforeError') {
    statusCode = 401;
    message = 'Invalid authentication token';
  }

  // In production, never leak unexpected internal/DB/library error details
  if (env.nodeEnv === 'production' && statusCode >= 500) {
    message = 'Internal server error';
    details = undefined;
  } else if (typeof message === 'string') {
    // Sanitize any potential connection string credentials from non-production error text
    message = message.replace(
      /mongodb(\+srv)?:\/\/[^@\s]+@/gi,
      'mongodb$1://***:***@'
    );
  }

  res.status(statusCode).json({
    success: false,
    ...(code ? { code } : {}),
    error: message,
    ...(details ? { details } : {}),
  });
}
