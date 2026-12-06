import crypto from 'crypto';

export const HISTORY_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const MAX_HISTORY_ITEMS = 50;

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  createdAt: number;
}

export interface CalculationRecord {
  id: string;
  expression: string;
  result: string;
  timestamp: number;
  expiresAt: number;
}

const usersByEmail = new Map<string, UserRecord>();
const usersById = new Map<string, UserRecord>();
const historyByUserId = new Map<string, CalculationRecord[]>();
const revokedTokens = new Map<string, number>();

export function findUserByEmail(email: string): UserRecord | undefined {
  return usersByEmail.get(email.trim().toLowerCase());
}

export function findUserById(id: string): UserRecord | undefined {
  return usersById.get(id);
}

export function createUser(input: {
  email: string;
  name: string;
  passwordHash: string;
}): UserRecord {
  const normalizedEmail = input.email.trim().toLowerCase();
  const user: UserRecord = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    name: input.name.trim() || normalizedEmail.split('@')[0],
    passwordHash: input.passwordHash,
    createdAt: Date.now(),
  };

  usersByEmail.set(normalizedEmail, user);
  usersById.set(user.id, user);
  historyByUserId.set(user.id, []);
  return user;
}

export function getActiveHistory(userId: string): CalculationRecord[] {
  const now = Date.now();
  const existing = historyByUserId.get(userId) ?? [];
  const active = existing.filter((item) => item.expiresAt > now);

  if (active.length !== existing.length) {
    historyByUserId.set(userId, active);
  }
  return active;
}

export function addHistory(
  userId: string,
  expression: string,
  result: string
): CalculationRecord {
  const now = Date.now();
  const record: CalculationRecord = {
    id: crypto.randomUUID(),
    expression,
    result,
    timestamp: now,
    expiresAt: now + HISTORY_TTL_MS,
  };

  const active = getActiveHistory(userId);
  const updated = [record, ...active].slice(0, MAX_HISTORY_ITEMS);
  historyByUserId.set(userId, updated);
  return record;
}

export function deleteHistoryItem(userId: string, itemId: string): boolean {
  const active = getActiveHistory(userId);
  const next = active.filter((item) => item.id !== itemId);
  if (next.length === active.length) {
    return false;
  }
  historyByUserId.set(userId, next);
  return true;
}

export function clearHistory(userId: string): void {
  historyByUserId.set(userId, []);
}

export function revokeToken(jti: string, expiresAtMs: number): void {
  const now = Date.now();
  for (const [tokenId, exp] of revokedTokens.entries()) {
    if (exp <= now) {
      revokedTokens.delete(tokenId);
    }
  }
  revokedTokens.set(jti, expiresAtMs);
}

export function isTokenRevoked(jti: string): boolean {
  const exp = revokedTokens.get(jti);
  if (exp === undefined) {
    return false;
  }
  if (exp <= Date.now()) {
    revokedTokens.delete(jti);
    return false;
  }
  return true;
}

export function resetStore(): void {
  usersByEmail.clear();
  usersById.clear();
  historyByUserId.clear();
  revokedTokens.clear();
}
