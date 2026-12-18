import {
  ISSUE_CATEGORIES,
  ISSUE_PRIORITIES,
  ISSUE_STATUSES,
} from '../models/Issue.js';

function isPlainString(val) {
  return typeof val === 'string';
}

export function validateCreateIssue(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};

  if (!isPlainString(body.title) || body.title.trim().length < 3) {
    errors.push('Title is required and must be at least 3 characters');
  } else if (body.title.trim().length > 140) {
    errors.push('Title cannot exceed 140 characters');
  } else {
    sanitized.title = body.title.trim();
  }

  if (!isPlainString(body.description) || body.description.trim().length < 10) {
    errors.push('Description is required and must be at least 10 characters');
  } else if (body.description.trim().length > 5000) {
    errors.push('Description cannot exceed 5000 characters');
  } else {
    sanitized.description = body.description.trim();
  }

  if (body.status !== undefined) {
    if (!isPlainString(body.status) || !ISSUE_STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`);
    } else {
      sanitized.status = body.status;
    }
  } else {
    sanitized.status = 'Open';
  }

  if (body.priority !== undefined) {
    if (
      !isPlainString(body.priority) ||
      !ISSUE_PRIORITIES.includes(body.priority)
    ) {
      errors.push(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`);
    } else {
      sanitized.priority = body.priority;
    }
  } else {
    sanitized.priority = 'Medium';
  }

  if (body.category !== undefined) {
    if (
      !isPlainString(body.category) ||
      !ISSUE_CATEGORIES.includes(body.category)
    ) {
      errors.push(`Category must be one of: ${ISSUE_CATEGORIES.join(', ')}`);
    } else {
      sanitized.category = body.category;
    }
  } else {
    sanitized.category = 'Bug';
  }

  if (body.assignee !== undefined && body.assignee !== null) {
    if (!isPlainString(body.assignee)) {
      errors.push('Assignee must be a string');
    } else if (body.assignee.trim().length > 80) {
      errors.push('Assignee cannot exceed 80 characters');
    } else {
      sanitized.assignee = body.assignee.trim() || 'Unassigned';
    }
  } else {
    sanitized.assignee = 'Unassigned';
  }

  // Note: reporter and actor identities are derived strictly from req.user on the server.
  // Any client-supplied reporter or actor fields are intentionally ignored.

  if (body.resolutionNotes !== undefined && body.resolutionNotes !== null) {
    if (!isPlainString(body.resolutionNotes)) {
      errors.push('Resolution notes must be a string');
    } else if (body.resolutionNotes.trim().length > 2000) {
      errors.push('Resolution notes cannot exceed 2000 characters');
    } else {
      sanitized.resolutionNotes = body.resolutionNotes.trim();
    }
  } else {
    sanitized.resolutionNotes = '';
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateUpdateIssue(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};

  if (body.title !== undefined) {
    if (!isPlainString(body.title) || body.title.trim().length < 3) {
      errors.push('Title must be at least 3 characters');
    } else if (body.title.trim().length > 140) {
      errors.push('Title cannot exceed 140 characters');
    } else {
      sanitized.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (
      !isPlainString(body.description) ||
      body.description.trim().length < 10
    ) {
      errors.push('Description must be at least 10 characters');
    } else if (body.description.trim().length > 5000) {
      errors.push('Description cannot exceed 5000 characters');
    } else {
      sanitized.description = body.description.trim();
    }
  }

  if (body.status !== undefined) {
    if (!isPlainString(body.status) || !ISSUE_STATUSES.includes(body.status)) {
      errors.push(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`);
    } else {
      sanitized.status = body.status;
    }
  }

  if (body.priority !== undefined) {
    if (
      !isPlainString(body.priority) ||
      !ISSUE_PRIORITIES.includes(body.priority)
    ) {
      errors.push(`Priority must be one of: ${ISSUE_PRIORITIES.join(', ')}`);
    } else {
      sanitized.priority = body.priority;
    }
  }

  if (body.category !== undefined) {
    if (
      !isPlainString(body.category) ||
      !ISSUE_CATEGORIES.includes(body.category)
    ) {
      errors.push(`Category must be one of: ${ISSUE_CATEGORIES.join(', ')}`);
    } else {
      sanitized.category = body.category;
    }
  }

  if (body.assignee !== undefined) {
    if (body.assignee === null) {
      sanitized.assignee = 'Unassigned';
    } else if (!isPlainString(body.assignee)) {
      errors.push('Assignee must be a string');
    } else if (body.assignee.trim().length > 80) {
      errors.push('Assignee cannot exceed 80 characters');
    } else {
      sanitized.assignee = body.assignee.trim() || 'Unassigned';
    }
  }

  if (body.resolutionNotes !== undefined) {
    if (body.resolutionNotes === null) {
      sanitized.resolutionNotes = '';
    } else if (!isPlainString(body.resolutionNotes)) {
      errors.push('Resolution notes must be a string');
    } else if (body.resolutionNotes.trim().length > 2000) {
      errors.push('Resolution notes cannot exceed 2000 characters');
    } else {
      sanitized.resolutionNotes = body.resolutionNotes.trim();
    }
  }

  if (Object.keys(sanitized).length === 0 && errors.length === 0) {
    errors.push('At least one updatable field must be provided');
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}

export function validateStatusUpdate(body) {
  const errors = [];
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { valid: false, errors: ['Request body must be a JSON object'] };
  }

  const sanitized = {};

  if (!isPlainString(body.status) || !ISSUE_STATUSES.includes(body.status)) {
    errors.push(`Status must be one of: ${ISSUE_STATUSES.join(', ')}`);
  } else {
    sanitized.status = body.status;
  }

  if (body.resolutionNotes !== undefined && body.resolutionNotes !== null) {
    if (!isPlainString(body.resolutionNotes)) {
      errors.push('Resolution notes must be a string');
    } else if (body.resolutionNotes.trim().length > 2000) {
      errors.push('Resolution notes cannot exceed 2000 characters');
    } else {
      sanitized.resolutionNotes = body.resolutionNotes.trim();
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    sanitized,
  };
}
