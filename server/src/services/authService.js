import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

// Precomputed dummy bcrypt hash to ensure consistent timing when email is not found
const DUMMY_PASSWORD_HASH =
  '$2a$10$CwTycUXWue0Thq9StjUM0uJ8h7xN1C6qL5x7Y2o7H5mK1uX8y7yUu';

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
      name: user.name,
    },
    env.jwtSecret,
    {
      algorithm: 'HS256',
      expiresIn: env.jwtExpiresIn,
    }
  );
}

function sanitizeUser(userDoc) {
  return {
    _id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    isActive: userDoc.isActive,
    lastLoginAt: userDoc.lastLoginAt,
    createdAt: userDoc.createdAt,
  };
}

export async function getBootstrapStatus() {
  const adminExists = await User.exists({ role: 'Admin' });
  return {
    hasAdmin: Boolean(adminExists),
  };
}

export async function bootstrapAdmin({ name, email, password }) {
  const existingAdminCount = await User.countDocuments({ role: 'Admin' });
  if (existingAdminCount > 0) {
    throw new AppError(
      'Initial administrator account already exists. Please sign in.',
      403
    );
  }

  const existingEmail = await User.exists({ email });
  if (existingEmail) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'Admin',
    isActive: true,
    lastLoginAt: new Date(),
  });

  const token = signAuthToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function registerDeveloper({ name, email, password }) {
  const existingEmail = await User.exists({ email });
  if (existingEmail) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'Developer',
    isActive: true,
    lastLoginAt: new Date(),
  });

  const token = signAuthToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user) {
    await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
    throw new AppError('Invalid email or password', 401);
  }

  const isMatch = await bcrypt.compare(password, user.passwordHash);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.isActive === false) {
    throw new AppError(
      'This account has been deactivated. Contact an administrator.',
      403
    );
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signAuthToken(user);
  return {
    token,
    user: sanitizeUser(user),
  };
}

export async function getCurrentUser(userId) {
  const user = await User.findById(userId).lean();
  if (!user) {
    throw new AppError('User account not found', 404);
  }
  return sanitizeUser(user);
}
