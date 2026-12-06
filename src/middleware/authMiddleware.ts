import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';
import { findUserById, isTokenRevoked } from '../store/dataStore';

const JWT_SECRET =
  process.env.JWT_SECRET || 'local-dev-jwt-secret-set-env-in-production';
const TOKEN_TTL = '24h';

export interface AuthUserContext {
  id: string;
  email: string;
  jti: string;
  expMs: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUserContext;
}

export function signAuthToken(user: { id: string; email: string }): {
  token: string;
  expiresIn: string;
} {
  const jti = crypto.randomUUID();
  const token = jwt.sign({ sub: user.id, email: user.email, jti }, JWT_SECRET, {
    expiresIn: TOKEN_TTL,
  });
  return { token, expiresIn: TOKEN_TTL };
}

export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res
      .status(401)
      .json({ error: 'Missing or invalid Authorization Bearer token.' });
    return;
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing Authorization token.' });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    if (typeof decoded !== 'object' || decoded === null) {
      res.status(401).json({ error: 'Invalid token payload.' });
      return;
    }

    const sub = typeof decoded.sub === 'string' ? decoded.sub : '';
    const email = typeof decoded.email === 'string' ? decoded.email : '';
    const jti = typeof decoded.jti === 'string' ? decoded.jti : '';
    const exp = typeof decoded.exp === 'number' ? decoded.exp : 0;

    if (!sub || !jti || !exp) {
      res.status(401).json({ error: 'Malformed token.' });
      return;
    }

    if (isTokenRevoked(jti)) {
      res
        .status(401)
        .json({ error: 'Token has been revoked. Please log in again.' });
      return;
    }

    const user = findUserById(sub);
    if (!user) {
      res.status(401).json({ error: 'Account not found.' });
      return;
    }

    req.user = {
      id: user.id,
      email: email || user.email,
      jti,
      expMs: exp * 1000,
    };
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired token.' });
  }
}
