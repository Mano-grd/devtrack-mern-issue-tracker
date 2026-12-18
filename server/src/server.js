import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';

async function startServer() {
  const app = createApp();

  try {
    await connectDB(env.mongoUri);
    console.log('[DevTrack API] Connected to MongoDB successfully.');
  } catch (err) {
    console.error(`[DevTrack API] ${err.message}`);
    console.error(
      '[DevTrack API] Server will respond with 503 on database endpoints until MongoDB is reachable.'
    );
  }

  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[DevTrack API] Listening on http://localhost:${env.port}`);
  });
}

startServer();
