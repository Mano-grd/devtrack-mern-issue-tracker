import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import { env } from '../config/env.js';
import { AppError } from '../middleware/errorHandler.js';

function sanitizeUser(user) {
  return {
    _id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
    createdAt: user.createdAt,
  };
}

export async function listUsers() {
  const users = await User.find({})
    .select('_id name email role isActive lastLoginAt createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return users.map(sanitizeUser);
}

export async function createUser({ name, email, password, role }) {
  const existingEmail = await User.exists({ email });
  if (existingEmail) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptRounds);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive: true,
  });

  return sanitizeUser(user);
}

export async function updateUser(targetId, updates, currentUser) {
  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError('User not found', 404);
  }

  const isSelf = String(target._id) === String(currentUser._id);
  const demotingAdmin =
    target.role === 'Admin' && updates.role && updates.role !== 'Admin';
  const deactivatingAdmin =
    target.role === 'Admin' && updates.isActive === false;

  if (demotingAdmin || deactivatingAdmin) {
    const activeAdmins = await User.countDocuments({
      role: 'Admin',
      isActive: true,
    });
    if (activeAdmins <= 1) {
      throw new AppError(
        'Cannot demote or deactivate the last active Administrator account',
        400
      );
    }
  }

  if (isSelf && updates.isActive === false) {
    throw new AppError(
      'You cannot deactivate your own active session account',
      400
    );
  }

  if (updates.role !== undefined) {
    target.role = updates.role;
  }
  if (updates.isActive !== undefined) {
    target.isActive = updates.isActive;
  }

  await target.save();
  return sanitizeUser(target);
}

export async function deleteUser(targetId, currentUser) {
  const target = await User.findById(targetId);
  if (!target) {
    throw new AppError('User not found', 404);
  }

  if (String(target._id) === String(currentUser._id)) {
    throw new AppError('You cannot delete your own active account', 400);
  }

  if (target.role === 'Admin' && target.isActive) {
    const activeAdmins = await User.countDocuments({
      role: 'Admin',
      isActive: true,
    });
    if (activeAdmins <= 1) {
      throw new AppError(
        'Cannot delete the last active Administrator account',
        400
      );
    }
  }

  await User.deleteOne({ _id: target._id });
  return {
    deletedId: String(target._id),
    email: target.email,
  };
}
