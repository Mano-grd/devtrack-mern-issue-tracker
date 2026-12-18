import express from 'express';
import helmet from 'helmet';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { connectDB } from './server/src/config/db.js';
import { env, hasConfiguredJwtSecret } from './server/src/config/env.js';
import { buildHelmetOptions } from './server/src/config/security.js';
import { createApiRouter } from './server/src/app.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet(buildHelmetOptions(isProd)));

  if (isProd && !hasConfiguredJwtSecret()) {
    console.warn(
      '[DevTrack] Warning: JWT_SECRET is not set in environment. Using ephemeral per-process runtime secret.'
    );
  }

  // Attempt MongoDB connection (no silent fallback if unavailable)
  try {
    await connectDB(env.mongoUri);
    console.log('[DevTrack] Connected to MongoDB.');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[DevTrack] ${message}`);
    console.error(
      '[DevTrack] Database routes will return HTTP 503 until MONGODB_URI is configured and reachable.'
    );
  }

  // Mount Express REST API under /api
  app.use('/api', createApiRouter());

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`[DevTrack] Full-stack server running at http://localhost:${port}`);
  });
}

startServer();
