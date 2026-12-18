import { USER_ROLES } from '../models/User.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isPlainString(val) {
  return typeof val === 'string';
}

function validateName(name, errors) {
  if (!isPlainString(name) || name.trim().length < 2) {
    errors.push('Name is required and must be at least 2 characters');
    return null;
  }
  if (name.trim().length > 80) {
    errors.push('Name cannot exceed 80 characters');
    return null;
  }
  return name.trim();
}

function validateEmail(email, errors) {
  if (!isPlainString(email) || !email.trim()) {
    errors.push('Email is required');
    return null;
  }
  const normalized = email.trim().toLowerCase();
  if (normalized.length > 120 || !EMAIL_REGEX.test(normalized)) {
    errors.push('Please provide a valid email address');
    return null;
  }
  return normalized;
}

function validatePassword(password, errors) {
  if (!isPlainString(password) || password.length < 8) {
    errors.push('Password must be at least 8 characters');
    return null;
  }
  if (password.length > 128) {
    errors.push('Password cannot exceed 128 characters');
    return null;
  }
  if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) {
    errors.push('Password must contain at least one letter and one number');
    return null;
  }
  return password;
}

export function validateRegister(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};
  const name = validateName(body.name, errors);
  if (name) sanitized.name = name;

  const email = validateEmail(body.email, errors);
  if (email) sanitized.email = email;

  const password = validatePassword(body.password, errors);
  if (password) sanitized.password = password;

  if (body.role !== undefined) {
    if (!isPlainString(body.role)) {
      errors.push('Role must be a string');
    } else if (body.role !== 'Developer') {
      return {
        valid: false,
        forbiddenRole: true,
        errors: ['Public registration can only create Developer accounts'],
      };
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateBootstrapAdmin(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};
  const name = validateName(body.name, errors);
  if (name) sanitized.name = name;

  const email = validateEmail(body.email, errors);
  if (email) sanitized.email = email;

  const password = validatePassword(body.password, errors);
  if (password) sanitized.password = password;

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateLogin(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};
  const email = validateEmail(body.email, errors);
  if (email) sanitized.email = email;

  if (!isPlainString(body.password) || !body.password) {
    errors.push('Password is required');
  } else if (body.password.length > 128) {
    errors.push('Invalid credentials');
  } else {
    sanitized.password = body.password;
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateAdminCreateUser(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};
  const name = validateName(body.name, errors);
  if (name) sanitized.name = name;

  const email = validateEmail(body.email, errors);
  if (email) sanitized.email = email;

  const password = validatePassword(body.password, errors);
  if (password) sanitized.password = password;

  if (body.role !== undefined) {
    if (!isPlainString(body.role) || !USER_ROLES.includes(body.role)) {
      errors.push(`Role must be one of: ${USER_ROLES.join(', ')}`);
    } else {
      sanitized.role = body.role;
    }
  } else {
    sanitized.role = 'Developer';
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateUpdateUser(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};

  if (body.role !== undefined) {
    if (!isPlainString(body.role) || !USER_ROLES.includes(body.role)) {
      errors.push(`Role must be one of: ${USER_ROLES.join(', ')}`);
    } else {
      sanitized.role = body.role;
    }
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      errors.push('isActive must be a boolean');
    } else {
      sanitized.isActive = body.isActive;
    }
  }

  if (Object.keys(sanitized).length === 0 && errors.length === 0) {
    errors.push('At least one updatable field (role or isActive) is required');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}
