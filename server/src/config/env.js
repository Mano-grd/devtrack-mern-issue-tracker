import crypto from 'crypto';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load server/.env if present, then root .env without overriding runtime env vars
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

// Ephemeral per-process random secret when JWT_SECRET is omitted in local/dev/test
const RUNTIME_FALLBACK_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export function getMongoUri() {
  return (process.env.MONGODB_URI || '').trim();
}

export function getJwtSecret() {
  return (process.env.JWT_SECRET || '').trim() || RUNTIME_FALLBACK_JWT_SECRET;
}

export function hasConfiguredJwtSecret() {
  return Boolean((process.env.JWT_SECRET || '').trim());
}

export function normalizeOrigin(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  try {
    return new URL(trimmed).origin;
  } catch {
    return trimmed.replace(/\/+$/, '');
  }
}

export function getAllowedOrigins() {
  const configured = (
    process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000'
  )
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const appUrl = normalizeOrigin(process.env.APP_URL);
  if (
    appUrl &&
    appUrl !== 'MY_APP_URL' &&
    !configured.includes(appUrl)
  ) {
    configured.push(appUrl);
  }

  return configured;
}

export const env = {
  get port() {
    return Number(process.env.PORT) || 5000;
  },
  get nodeEnv() {
    return process.env.NODE_ENV || 'development';
  },
  get mongoUri() {
    return getMongoUri();
  },
  get jwtSecret() {
    return getJwtSecret();
  },
  get jwtExpiresIn() {
    return (process.env.JWT_EXPIRES_IN || '7d').trim();
  },
  get bcryptRounds() {
    const parsed = Number(process.env.BCRYPT_ROUNDS);
    if (!Number.isFinite(parsed)) return 10;
    return Math.min(14, Math.max(8, Math.floor(parsed)));
  },
  get corsOrigin() {
    return getAllowedOrigins().join(',');
  },
};
