import express from 'express';
import * as authController from '../controllers/authController.js';
import requireDb from '../middleware/requireDb.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.use(requireDb);

router.get('/bootstrap-status', authController.getBootstrapStatus);
router.post('/bootstrap-admin', authController.bootstrapAdmin);
router.post('/register', authController.register);
router.post('/login', authController.login);
router.get('/me', authenticate, authController.me);

export default router;
