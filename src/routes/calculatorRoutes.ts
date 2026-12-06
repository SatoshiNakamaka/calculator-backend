import { Router, type Response } from 'express';
import {
  evaluateBinaryOperation,
  evaluateExpression,
  formatResult,
  type BinaryOperation,
} from '../utils/calculatorEngine';
import {
  addHistory,
  clearHistory,
  deleteHistoryItem,
  getActiveHistory,
} from '../store/dataStore';
import {
  requireAuth,
  type AuthenticatedRequest,
} from '../middleware/authMiddleware';

const router = Router();
const VALID_OPERATIONS = new Set<BinaryOperation>([
  'add',
  'subtract',
  'multiply',
  'divide',
]);

router.use(requireAuth);

router.post('/calculate', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const expression =
    typeof req.body?.expression === 'string' ? req.body.expression.trim() : '';

  if (!expression) {
    res.status(400).json({ error: 'An expression string is required.' });
    return;
  }

  try {
    const result = evaluateExpression(expression);
    const formattedResult = formatResult(result);
    const historyItem = addHistory(req.user.id, expression, formattedResult);

    res.status(200).json({
      expression,
      result,
      formattedResult,
      historyItem,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Invalid expression.',
    });
  }
});

router.post('/:operation', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const op = req.params.operation as BinaryOperation;
  if (!VALID_OPERATIONS.has(op)) {
    res.status(404).json({
      error: `Unsupported operation "${req.params.operation}". Use add, subtract, multiply, divide, or calculate.`,
    });
    return;
  }

  const a = req.body?.a;
  const b = req.body?.b;

  try {
    const { result, expression } = evaluateBinaryOperation(op, a, b);
    const formattedResult = formatResult(result);
    const historyItem = addHistory(req.user.id, expression, formattedResult);

    res.status(200).json({
      operation: op,
      a,
      b,
      expression,
      result,
      formattedResult,
      historyItem,
    });
  } catch (err) {
    res.status(400).json({
      error: err instanceof Error ? err.message : 'Invalid calculation input.',
    });
  }
});

router.get('/history', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const history = getActiveHistory(req.user.id);
  res.status(200).json({
    count: history.length,
    retentionHours: 24,
    history,
  });
});

router.delete('/history/:id', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  const deleted = deleteHistoryItem(req.user.id, req.params.id);
  if (!deleted) {
    res.status(404).json({ error: 'History item not found.' });
    return;
  }

  res.status(200).json({ message: 'History item deleted.' });
});

router.delete('/history', (req: AuthenticatedRequest, res: Response) => {
  if (!req.user) {
    res.status(401).json({ error: 'Unauthorized.' });
    return;
  }

  clearHistory(req.user.id);
  res.status(200).json({ message: 'Calculation history cleared.' });
});

export default router;
