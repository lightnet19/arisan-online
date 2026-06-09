/**
 * Security middleware — helmet configuration with strict CSP, HSTS, and permissions.
 */
import helmet from 'helmet';
import type { Express } from 'express';

const SCRIPT_SRC = [
  "'self'",
  // Nonce will be added dynamically by Next.js in production
  process.env.NODE_ENV === 'development' ? "'unsafe-eval'" : '',
].filter(Boolean) as string[];

const CONNECT_SRC = [
  "'self'",
  process.env.BACKEND_URL || 'http://localhost:4000',
  process.env.FRONTEND_URL || 'http://localhost:3000',
].filter(Boolean) as string[];

const IMG_SRC = [
  "'self'",
  'data:',
  'blob:',
];

export function configureSecurityMiddleware(app: Express): void {
  app.use(
    helmet({
      // Content Security Policy
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: SCRIPT_SRC,
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: IMG_SRC,
          connectSrc: CONNECT_SRC,
          fontSrc: ["'self'"],
          objectSrc: ["'none'"],
          mediaSrc: ["'none'"],
          frameSrc: ["'none'"],
          formAction: ["'self'"],
          baseUri: ["'self'"],
          upgradeInsecureRequests: [],
        },
      },
      // HTTP Strict Transport Security — 1 year
      strictTransportSecurity: {
        maxAge: 31536000,
        includeSubDomains: true,
        preload: false,
      },
      // Referrer Policy
      referrerPolicy: {
        policy: 'strict-origin-when-cross-origin',
      },
      // X-Frame-Options
      frameguard: {
        action: 'deny',
      },
      // X-Content-Type-Options
      noSniff: true,
      // Remove X-Powered-By
      hidePoweredBy: true,
      // Disable DNS prefetch
      dnsPrefetchControl: { allow: false },
    })
  );
}
