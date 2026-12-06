import { Router, type Response } from 'express';
import bcrypt from 'bcryptjs';
import {
  createUser,
  findUserByEmail,
  findUserById,
  revokeToken,
} from '../store/dataStore';
import { validateEmail, validatePassword } from '../utils/authValidation';
import {
  requireAuth,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware';

const router = Router();

router.post('/register', async (req, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const password =
    typeof req.body?.password === 'string' ? req.body.password : '';
  const confirmPassword =
    typeof req.body?.confirmPassword === 'string'
      ? req.body.confirmPassword
      : undefined;
  const name = typeof req.body?.name === 'string' ? req.body.name : '';

  const emailError = validateEmail(email);
  if (emailError) {
    res.status(400).json({ error: emailError });
    return;
  }

  const passwordErrors = validatePassword(password);
  if (passwordErrors.length > 0) {
    res.status(400).json({
      error: passwordErrors[0],
      details: passwordErrors,
    });
    return;
  }

  if (confirmPassword !== undefined && password !== confirmPassword) {
    res.status(400).json({
      error: 'Passwords do not match. Passwords are case-sensitive.',
    });
    return;
  }

  if (findUserByEmail(email)) {
    res.status(409).json({
      error: 'An account with this email already exists.',
    });
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = createUser({ email, name, passwordHash });

  res.status(201).json({
    message: 'User registered successfully.',
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    },
  });
});

router.post('/login', async (req, res: Response) => {
  const email = typeof req.body?.email === 'string' ? req.body.email : '';
  const password =
    typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email.trim() || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const user = findUserByEmail(email);
  if (!user) {
    res.status(401).json({
      error: 'Invalid email or password. Passwords are case-sensitive.',
    });
    return;
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    res.status(401).json({
      error: 'Invalid email or password. Passwords are case-sensitive.',
    });
    return;
  }

  const { token, expiresIn } = signAuthToken({
    id: user.id,
    email: user.email,
  });

  res.status(200).json({
    message: 'Login successful.',
    token,
    tokenType: 'Bearer',
    expiresIn,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
  });
});

router.post(
  '/logout',
  requireAuth,
  (req: AuthenticatedRequest, res: Response) => {
    if (!req.user) {
      res.status(401).json({ error: 'Unauthorized.' });
      return;
    }

    revokeToken(req.user.jti, req.user.expMs);
    res.status(200).json({ message: 'Logged out successfully.' });
  }
);

router.get('/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const user = findUserById(req.user.id);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  res.status(200).json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      createdAt: user.createdAt,
    },
  });
});

export default router;
