import * as authService from '../services/authService.js';
import {
  validateBootstrapAdmin,
  validateLogin,
  validateRegister,
} from '../validators/authValidator.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getBootstrapStatus(_req, res, next) {
  try {
    const status = await authService.getBootstrapStatus();
    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (err) {
    next(err);
  }
}

export async function bootstrapAdmin(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateBootstrapAdmin(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const result = await authService.bootstrapAdmin(sanitized);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function register(req, res, next) {
  try {
    const { valid, forbiddenRole, errors, sanitized } = validateRegister(
      req.body
    );
    if (!valid) {
      throw new AppError(errors[0], forbiddenRole ? 403 : 400, errors);
    }

    const result = await authService.registerDeveloper(sanitized);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateLogin(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const result = await authService.loginUser(sanitized);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUser(req.user._id);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}
