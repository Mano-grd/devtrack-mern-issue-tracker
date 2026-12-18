import express from 'express';
import * as dashboardController from '../controllers/dashboardController.js';
import requireDb from '../middleware/requireDb.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/stats', requireDb, authenticate, dashboardController.getStats);

export default router;
