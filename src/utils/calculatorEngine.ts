type OperatorValue = '+' | '-' | '*' | '/' | 'u-' | 'u+';

type Token =
  | { type: 'number'; value: number }
  | { type: 'operator'; value: OperatorValue }
  | { type: 'percent'; value: '%' }
  | { type: 'paren'; value: '(' | ')' };

export type BinaryOperation = 'add' | 'subtract' | 'multiply' | 'divide';

const PRECEDENCE: Record<OperatorValue, number> = {
  '+': 1,
  '-': 1,
  '*': 2,
  '/': 2,
  'u-': 3,
  'u+': 3,
};

const BINARY_OPERATORS = new Set(['+', '-', '*', '/']);

function isDigitOrDot(ch: string): boolean {
  return (ch >= '0' && ch <= '9') || ch === '.';
}

function normalizeNumber(value: number): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    throw new Error('Math error');
  }
  const precisionFixed = Number(value.toPrecision(12));
  return Object.is(precisionFixed, -0) ? 0 : precisionFixed;
}

function tokenize(rawExpression: string): Token[] {
  const normalized = rawExpression
    .replaceAll('×', '*')
    .replaceAll('÷', '/')
    .replaceAll('−', '-')
    .trim();

  if (!normalized) {
    throw new Error('Expression cannot be empty');
  }

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < normalized.length) {
    const char = normalized[i];

    if (char === ' ' || char === '\t' || char === '\n') {
      i += 1;
      continue;
    }

    if (isDigitOrDot(char)) {
      let numStr = '';
      let dotCount = 0;

      while (i < normalized.length && isDigitOrDot(normalized[i])) {
        if (normalized[i] === '.') {
          dotCount += 1;
        }
        numStr += normalized[i];
        i += 1;
      }

      if (numStr === '.' || dotCount > 1) {
        throw new Error('Invalid number format');
      }

      rawTokens.push({ type: 'number', value: parseFloat(numStr) });
      continue;
    }

    if (char === '(' || char === ')') {
      rawTokens.push({ type: 'paren', value: char });
      i += 1;
      continue;
    }

    if (char === '%') {
      rawTokens.push({ type: 'percent', value: '%' });
      i += 1;
      continue;
    }

    if (BINARY_OPERATORS.has(char)) {
      const prev = rawTokens[rawTokens.length - 1];
      const isUnaryPosition =
        !prev ||
        prev.type === 'operator' ||
        (prev.type === 'paren' && prev.value === '(');

      if (isUnaryPosition && (char === '-' || char === '+')) {
        rawTokens.push({
          type: 'operator',
          value: char === '-' ? 'u-' : 'u+',
        });
      } else {
        rawTokens.push({
          type: 'operator',
          value: char as '+' | '-' | '*' | '/',
        });
      }

      i += 1;
      continue;
    }

    throw new Error(`Invalid character: ${char}`);
  }

  const tokensWithImplicitMul: Token[] = [];
  for (const current of rawTokens) {
    const prev = tokensWithImplicitMul[tokensWithImplicitMul.length - 1];
    if (prev) {
      const prevEndsOperand =
        prev.type === 'number' ||
        prev.type === 'percent' ||
        (prev.type === 'paren' && prev.value === ')');
      const currentStartsOperand =
        (current.type === 'paren' && current.value === '(') ||
        (current.type === 'number' && prev.type !== 'number');

      if (prevEndsOperand && currentStartsOperand) {
        tokensWithImplicitMul.push({ type: 'operator', value: '*' });
      }
    }
    tokensWithImplicitMul.push(current);
  }

  return tokensWithImplicitMul;
}

function toRPN(tokens: Token[]): Token[] {
  const output: Token[] = [];
  const opStack: Token[] = [];

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    const prev = tokens[i - 1];

    if (token.type === 'number') {
      output.push(token);
      continue;
    }

    if (token.type === 'percent') {
      const validPrev =
        prev &&
        (prev.type === 'number' ||
          prev.type === 'percent' ||
          (prev.type === 'paren' && prev.value === ')'));
      if (!validPrev) {
        throw new Error('Invalid percentage usage');
      }
      output.push(token);
      continue;
    }

    if (token.type === 'operator') {
      const isRightAssoc = token.value === 'u-' || token.value === 'u+';
      while (opStack.length > 0) {
        const top = opStack[opStack.length - 1];
        if (top.type !== 'operator') break;

        const topPrec = PRECEDENCE[top.value];
        const currPrec = PRECEDENCE[token.value];
        const shouldPop = isRightAssoc
          ? topPrec > currPrec
          : topPrec >= currPrec;

        if (shouldPop) {
          output.push(opStack.pop()!);
        } else {
          break;
        }
      }
      opStack.push(token);
      continue;
    }

    if (token.type === 'paren' && token.value === '(') {
      opStack.push(token);
      continue;
    }

    if (token.type === 'paren' && token.value === ')') {
      if (prev && prev.type === 'paren' && prev.value === '(') {
        throw new Error('Empty parentheses');
      }

      let foundOpening = false;
      while (opStack.length > 0) {
        const top = opStack.pop()!;
        if (top.type === 'paren' && top.value === '(') {
          foundOpening = true;
          break;
        }
        output.push(top);
      }

      if (!foundOpening) {
        throw new Error('Mismatched parentheses');
      }
    }
  }

  while (opStack.length > 0) {
    const top = opStack.pop()!;
    if (top.type === 'paren') {
      throw new Error('Mismatched parentheses');
    }
    output.push(top);
  }

  return output;
}

function evaluateRPN(rpn: Token[]): number {
  const stack: number[] = [];

  for (const token of rpn) {
    if (token.type === 'number') {
      stack.push(token.value);
      continue;
    }

    if (token.type === 'percent') {
      const operand = stack.pop();
      if (operand === undefined) {
        throw new Error('Invalid expression');
      }
      stack.push(operand / 100);
      continue;
    }

    if (
      token.type === 'operator' &&
      (token.value === 'u-' || token.value === 'u+')
    ) {
      const operand = stack.pop();
      if (operand === undefined) {
        throw new Error('Invalid expression');
      }
      stack.push(token.value === 'u-' ? -operand : operand);
      continue;
    }

    if (token.type === 'operator') {
      const right = stack.pop();
      const left = stack.pop();
      if (left === undefined || right === undefined) {
        throw new Error('Invalid expression');
      }

      switch (token.value) {
        case '+':
          stack.push(left + right);
          break;
        case '-':
          stack.push(left - right);
          break;
        case '*':
          stack.push(left * right);
          break;
        case '/':
          if (right === 0) {
            throw new Error('Cannot divide by zero');
          }
          stack.push(left / right);
          break;
      }
    }
  }

  if (stack.length !== 1) {
    throw new Error('Invalid expression');
  }

  return normalizeNumber(stack[0]);
}

export function evaluateExpression(expression: string): number {
  const tokens = tokenize(expression);
  const rpn = toRPN(tokens);
  return evaluateRPN(rpn);
}

export function evaluateBinaryOperation(
  operation: BinaryOperation,
  a: number,
  b: number
): { result: number; expression: string } {
  if (
    typeof a !== 'number' ||
    typeof b !== 'number' ||
    !Number.isFinite(a) ||
    !Number.isFinite(b)
  ) {
    throw new Error('Operands a and b must be valid finite numbers');
  }

  switch (operation) {
    case 'add':
      return { result: normalizeNumber(a + b), expression: `${a} + ${b}` };
    case 'subtract':
      return { result: normalizeNumber(a - b), expression: `${a} - ${b}` };
    case 'multiply':
      return { result: normalizeNumber(a * b), expression: `${a} * ${b}` };
    case 'divide':
      if (b === 0) {
        throw new Error('Cannot divide by zero');
      }
      return { result: normalizeNumber(a / b), expression: `${a} / ${b}` };
  }
}

export function formatResult(value: number): string {
  if (Math.abs(value) >= 1e12 || (value !== 0 && Math.abs(value) < 1e-9)) {
    return value.toExponential(6).replace(/\.?0+e/, 'e');
  }
  return String(value);
}
