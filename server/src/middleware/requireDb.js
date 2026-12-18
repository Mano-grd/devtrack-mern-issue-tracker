import {
  ensureDbConnected,
  getDbStatus,
  isDbConnected,
} from '../config/db.js';

export default async function requireDb(req, res, next) {
  if (!isDbConnected()) {
    await ensureDbConnected();
  }

  if (!isDbConnected()) {
    const dbStatus = getDbStatus();
    return res.status(503).json({
      success: false,
      code: 'DB_UNAVAILABLE',
      error:
        dbStatus.lastError ||
        'MongoDB database is not connected. Check MONGODB_URI configuration.',
    });
  }
  return next();
}
