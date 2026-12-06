import express from 'express';
import cors from 'cors';
import authRoutes from './routes/authRoutes';
import calculatorRoutes from './routes/calculatorRoutes';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware';

export const app = express();

app.disable('x-powered-by');

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  next();
});

const allowedOrigin = process.env.CORS_ORIGIN || '*';
app.use(
  cors({
    origin: allowedOrigin,
    methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

app.use(express.json({ limit: '16kb' }));

app.get('/', (_req, res) => {
  res.status(200).json({
    service: 'Calculator REST API',
    status: 'running',
    endpoints: {
      health: 'GET /health',
      register: 'POST /api/auth/register',
      login: 'POST /api/auth/login',
      logout: 'POST /api/auth/logout (Bearer token)',
      me: 'GET /api/auth/me (Bearer token)',
      calculateExpression: 'POST /api/calculator/calculate (Bearer token)',
      binaryOperations:
        'POST /api/calculator/{add|subtract|multiply|divide} (Bearer token)',
      getHistory: 'GET /api/calculator/history (Bearer token)',
      deleteHistoryItem: 'DELETE /api/calculator/history/:id (Bearer token)',
      clearHistory: 'DELETE /api/calculator/history (Bearer token)',
    },
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/calculator', calculatorRoutes);

app.use(notFoundHandler);
app.use(errorHandler);
