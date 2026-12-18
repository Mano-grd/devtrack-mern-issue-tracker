import express from 'express';
import * as userController from '../controllers/userController.js';
import requireDb from '../middleware/requireDb.js';
import validateObjectId from '../middleware/validateObjectId.js';
import { authenticate, requireRole } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireDb, authenticate, requireRole('Admin'));

router.get('/', userController.getUsers);
router.post('/', userController.createUser);
router.patch('/:id/role', validateObjectId, userController.updateUser);
router.delete('/:id', validateObjectId, userController.deleteUser);

export default router;
