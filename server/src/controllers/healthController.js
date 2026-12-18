import { ensureDbConnected, getDbStatus, isDbConnected } from '../config/db.js';
import { env } from '../config/env.js';

export async function getHealth(_req, res) {
  if (!isDbConnected()) {
    await ensureDbConnected();
  }

  const db = getDbStatus();
  const statusCode = db.connected ? 200 : 503;
  const isProd = env.nodeEnv === 'production';

  res.status(statusCode).json({
    success: db.connected,
    service: 'devtrack-api',
    environment: env.nodeEnv,
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    database: {
      connected: db.connected,
      state: db.stateLabel,
      dbName: isProd ? undefined : db.dbName,
      error:
        isProd && db.lastError
          ? 'Database connection unavailable'
          : db.lastError,
    },
  });
}
