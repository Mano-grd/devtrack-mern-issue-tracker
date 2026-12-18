import { env } from './env.js';

/**
 * @param {boolean} [isProd]
 * @returns {import('helmet').HelmetOptions}
 */
export function buildHelmetOptions(isProd = env.nodeEnv === 'production') {
  return {
    // Allow embedding inside AI Studio preview iframe while enforcing frame-ancestors
    frameguard: false,
    crossOriginEmbedderPolicy: false,
    referrerPolicy: { policy: /** @type {const} */ ('strict-origin-when-cross-origin') },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        baseUri: ["'self'"],
        objectSrc: ["'none'"],
        formAction: ["'self'"],
        scriptSrc: isProd
          ? ["'self'"]
          : ["'self'", "'unsafe-inline'", "'unsafe-eval'"],
        styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
        imgSrc: ["'self'", 'data:', 'blob:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'self'", 'https://aistudio.google.com', 'https://*.google.com'],
        upgradeInsecureRequests: null,
      },
    },
  };
}
