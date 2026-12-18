import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from './errorHandler.js';

export async function authenticate(req, _res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('Authentication required', 401));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(new AppError('Authentication required', 401));
    }

    const decoded = jwt.verify(token, env.jwtSecret, {
      algorithms: ['HS256'],
    });

    if (!decoded || typeof decoded !== 'object' || !decoded.sub) {
      return next(new AppError('Invalid authentication token', 401));
    }

    const user = await User.findById(decoded.sub)
      .select('_id name email role isActive')
      .lean();

    if (!user) {
      return next(new AppError('User account no longer exists', 401));
    }

    if (user.isActive === false) {
      return next(new AppError('User account is deactivated', 403));
    }

    req.user = {
      _id: user._id,
      id: String(user._id),
      name: user.name,
      email: user.email,
      role: user.role,
    };

    return next();
  } catch (err) {
    if (err?.name === 'TokenExpiredError') {
      return next(new AppError('Authentication token has expired', 401));
    }
    if (err?.name === 'JsonWebTokenError' || err?.name === 'NotBeforeError') {
      return next(new AppError('Invalid authentication token', 401));
    }
    return next(err);
  }
}

export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'Forbidden: you do not have permission to perform this action',
          403
        )
      );
    }
    return next();
  };
}
