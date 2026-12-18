import express from 'express';
import * as issueController from '../controllers/issueController.js';
import validateObjectId from '../middleware/validateObjectId.js';
import requireDb from '../middleware/requireDb.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireDb, authenticate);

router.get('/', issueController.getIssues);
router.post('/', issueController.createIssue);
router.get('/:id', validateObjectId, issueController.getIssueById);
router.put('/:id', validateObjectId, issueController.updateIssue);
router.patch('/:id/status', validateObjectId, issueController.updateIssueStatus);
router.delete(
  '/:id',
  validateObjectId,
  requireRole('Admin'),
  issueController.deleteIssue
);

export default router;
