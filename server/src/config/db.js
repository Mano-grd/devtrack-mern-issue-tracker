import mongoose from 'mongoose';
import { getMongoUri } from './env.js';

const READY_STATE_LABELS = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let lastConnectionError = null;
let inFlightConnect = null;
let lastAttemptAt = 0;

function sanitizeErrorMessage(err) {
  if (!err) return 'Unknown database error';
  const raw = err.message || String(err);
  // Strip any credentials if a URI accidentally appears in a driver error
  return raw.replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://***:***@');
}

function encodeUserInfoPart(part) {
  return part.replace(/[:/?#[\]@ ]/g, (ch) => encodeURIComponent(ch));
}

export function normalizeMongoUri(rawUri) {
  let uri = String(rawUri || '').trim();
  if (!uri) return '';

  // Handle accidental "MONGODB_URI=..." paste
  if (uri.startsWith('MONGODB_URI=')) {
    uri = uri.slice('MONGODB_URI='.length).trim();
  }

  // Handle accidental surrounding quotes from .env or secret UI
  if (
    (uri.startsWith('"') && uri.endsWith('"')) ||
    (uri.startsWith("'") && uri.endsWith("'"))
  ) {
    uri = uri.slice(1, -1).trim();
  }

  // Remove accidental line breaks
  uri = uri.replace(/[\r\n]+/g, '');

  const schemeMatch = uri.match(/^(mongodb(?:\+srv)?:\/\/)(.*)$/i);
  if (!schemeMatch) {
    return uri;
  }

  const [, scheme, rest] = schemeMatch;
  const pathIdx = rest.search(/[/?]/);
  const authority = pathIdx === -1 ? rest : rest.slice(0, pathIdx);
  const suffix = pathIdx === -1 ? '' : rest.slice(pathIdx);

  const lastAt = authority.lastIndexOf('@');
  if (lastAt === -1) {
    return `${scheme}${authority}${suffix}`;
  }

  const userInfo = authority.slice(0, lastAt);
  const hosts = authority.slice(lastAt + 1);
  const firstColon = userInfo.indexOf(':');

  if (firstColon === -1) {
    return `${scheme}${encodeUserInfoPart(userInfo)}@${hosts}${suffix}`;
  }

  const username = encodeUserInfoPart(userInfo.slice(0, firstColon));
  const password = encodeUserInfoPart(userInfo.slice(firstColon + 1));

  return `${scheme}${username}:${password}@${hosts}${suffix}`;
}

mongoose.connection.on('connected', () => {
  lastConnectionError = null;
});

mongoose.connection.on('error', (err) => {
  lastConnectionError = sanitizeErrorMessage(err);
});

mongoose.connection.on('disconnected', () => {
  if (!lastConnectionError) {
    lastConnectionError = 'MongoDB connection closed';
  }
});

export async function connectDB(uri) {
  const connectionString = normalizeMongoUri(uri);

  if (!connectionString) {
    lastConnectionError =
      'MONGODB_URI is not configured. Set MONGODB_URI in your environment or server/.env file.';
    throw new Error(lastConnectionError);
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (inFlightConnect) {
    return inFlightConnect;
  }

  lastAttemptAt = Date.now();
  inFlightConnect = (async () => {
    try {
      await mongoose.connect(connectionString, {
        serverSelectionTimeoutMS: 5000,
        socketTimeoutMS: 45000,
      });
      lastConnectionError = null;
      return mongoose.connection;
    } catch (err) {
      lastConnectionError = sanitizeErrorMessage(err);
      throw new Error(`MongoDB connection failed: ${lastConnectionError}`);
    } finally {
      inFlightConnect = null;
    }
  })();

  return inFlightConnect;
}

export async function ensureDbConnected() {
  if (mongoose.connection.readyState === 1) {
    return true;
  }
  if (process.env.NODE_ENV === 'test') {
    return false;
  }
  const uri = getMongoUri();
  if (!uri) {
    lastConnectionError =
      'MONGODB_URI is not configured. Set MONGODB_URI in your environment or server/.env file.';
    return false;
  }
  // Avoid hammering Atlas on rapid concurrent requests after a recent failure
  if (inFlightConnect) {
    try {
      await inFlightConnect;
      return mongoose.connection.readyState === 1;
    } catch {
      return false;
    }
  }
  if (Date.now() - lastAttemptAt < 3000) {
    return false;
  }
  try {
    await connectDB(uri);
    return true;
  } catch {
    return false;
  }
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

export function isDbConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDbStatus() {
  const readyState = mongoose.connection.readyState;
  return {
    connected: readyState === 1,
    readyState,
    stateLabel: READY_STATE_LABELS[readyState] || 'unknown',
    dbName: readyState === 1 ? mongoose.connection.name || null : null,
    lastError: readyState === 1 ? null : lastConnectionError,
  };
}
