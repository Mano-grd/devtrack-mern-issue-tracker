import * as issueService from '../services/issueService.js';
import {
  validateCreateIssue,
  validateStatusUpdate,
  validateUpdateIssue,
} from '../validators/issueValidator.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getIssues(req, res, next) {
  try {
    const result = await issueService.listIssues(req.query);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function getIssueById(req, res, next) {
  try {
    const result = await issueService.getIssueById(req.params.id);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function createIssue(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateCreateIssue(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const issue = await issueService.createIssue(sanitized, req.user);
    res.status(201).json({
      success: true,
      data: { issue },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIssue(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateUpdateIssue(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const result = await issueService.updateIssue(
      req.params.id,
      sanitized,
      req.user
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function updateIssueStatus(req, res, next) {
  try {
    const { valid, errors, sanitized } = validateStatusUpdate(req.body);
    if (!valid) {
      throw new AppError(errors[0], 400, errors);
    }

    const result = await issueService.updateIssueStatus(
      req.params.id,
      sanitized,
      req.user
    );
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteIssue(req, res, next) {
  try {
    const result = await issueService.deleteIssue(req.params.id, req.user);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}
