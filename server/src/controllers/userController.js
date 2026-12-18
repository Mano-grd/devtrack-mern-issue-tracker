import * as userService from '../services/userService.js';
import {
  validateAdminCreateUser,
  validateUpdateUser,
} from '../validators/authValidator.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getUsers(_req, res, next) {
  try {
    const users = await userService.listUsers();
    res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateAdminCreateUser(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const user = await userService.createUser(sanitized);
    res.status(201).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateUpdateUser(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const user = await userService.updateUser(req.params.id, sanitized, req.user);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const result = await userService.deleteUser(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
