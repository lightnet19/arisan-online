import 'express-async-errors';
import express, { NextFunction, Request, Response } from 'express';
import cors from 'cors';
import path from 'path';
import dotenv from 'dotenv';
import healthRouter from './routes/health';
import authRouter from './routes/auth';
import kycRouter from './routes/kyc';
import groupRouter from './routes/groups';
import paymentRouter from './routes/payments';
import adminRouter from './routes/admin';
import { serverError } from './utils/response';
import { ValidationError } from './utils/validate';
import { configureSecurityMiddleware } from './middleware/security';
import { globalLimiter, loginLimiter, heavyLimiter } from './middleware/rateLimiter';
import { requestLogger } from './middleware/requestLogger';

dotenv.config();

const app = express();

// Security headers (helmet)
configureSecurityMiddleware(app);

// CORS — strict to FRONTEND_URL only
const allowedOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:3000',
];
app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (server-to-server, curl, etc.)
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      return callback(null, true);
    }
    return callback(new Error('Not allowed by CORS'));
  },
  methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// Global rate limiter — 200 req/15min per IP
app.use(globalLimiter);

// Body parsing with size limit (1MB)
app.use(express.json({
  limit: '1mb',
  verify: (req, _res, buf) => {
    (req as any).rawBody = buf.toString('utf8');
  },
}));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Static files
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

// Request logging (after auth so user_id is available)
app.use(requestLogger);

// Routes with route-specific rate limiters
app.use('/api/health', healthRouter);
app.use('/api/auth', loginLimiter, authRouter);
app.use('/api/kyc', kycRouter);
app.use('/api/groups', groupRouter);
app.use('/api/payments', paymentRouter);
app.use('/api/admin', heavyLimiter, adminRouter);

app.get('/', (_req, res) => {
  res.json({ message: 'Arisan Digital API is online' });
});

// Global error handler
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ValidationError) {
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      code: err.code,
    });
  }
  return serverError(res, err);
});

// Catch unhandled promise rejections
process.on('unhandledRejection', (reason) => {
  console.error('[UnhandledRejection]', reason);
});

export default app;
