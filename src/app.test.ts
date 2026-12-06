import { describe, it, expect, beforeEach } from 'vitest';
import request from 'supertest';
import { app } from './app';
import { resetStore } from './store/dataStore';

describe('Calculator Backend REST API', () => {
  beforeEach(() => {
    resetStore();
  });

  it('serves API index and health check', async () => {
    const rootRes = await request(app).get('/');
    expect(rootRes.status).toBe(200);
    expect(rootRes.body.status).toBe('running');

    const healthRes = await request(app).get('/health');
    expect(healthRes.status).toBe(200);
    expect(healthRes.body.status).toBe('ok');
  });

  it('enforces password validation and duplicate checks on registration', async () => {
    const weakRes = await request(app)
      .post('/api/auth/register')
      .send({ email: 'user@example.com', password: 'weakpassword' });
    expect(weakRes.status).toBe(400);

    const mismatchRes = await request(app).post('/api/auth/register').send({
      email: 'user@example.com',
      password: 'Calc@2026',
      confirmPassword: 'calc@2026',
    });
    expect(mismatchRes.status).toBe(400);

    const okRes = await request(app).post('/api/auth/register').send({
      email: 'user@example.com',
      password: 'Calc@2026',
      confirmPassword: 'Calc@2026',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.user.email).toBe('user@example.com');
    expect(okRes.body.user.passwordHash).toBeUndefined();

    const dupRes = await request(app).post('/api/auth/register').send({
      email: 'USER@example.com',
      password: 'Calc@2026',
    });
    expect(dupRes.status).toBe(409);
  });

  it('authenticates case-sensitively, runs calculations, manages history, and revokes token on logout', async () => {
    await request(app).post('/api/auth/register').send({
      email: 'mahi@example.com',
      password: 'Calc@2026',
    });

    const wrongCaseRes = await request(app).post('/api/auth/login').send({
      email: 'mahi@example.com',
      password: 'calc@2026',
    });
    expect(wrongCaseRes.status).toBe(401);

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'mahi@example.com',
      password: 'Calc@2026',
    });
    expect(loginRes.status).toBe(200);
    const token = loginRes.body.token as string;
    expect(token).toBeTruthy();

    const unauthRes = await request(app)
      .post('/api/calculator/calculate')
      .send({ expression: '2+2' });
    expect(unauthRes.status).toBe(401);

    const exprRes = await request(app)
      .post('/api/calculator/calculate')
      .set('Authorization', `Bearer ${token}`)
      .send({ expression: '(2 + 3) * 4' });
    expect(exprRes.status).toBe(200);
    expect(exprRes.body.result).toBe(20);

    const floatRes = await request(app)
      .post('/api/calculator/calculate')
      .set('Authorization', `Bearer ${token}`)
      .send({ expression: '0.1 + 0.2' });
    expect(floatRes.status).toBe(200);
    expect(floatRes.body.result).toBe(0.3);

    const addRes = await request(app)
      .post('/api/calculator/add')
      .set('Authorization', `Bearer ${token}`)
      .send({ a: 12, b: 8 });
    expect(addRes.status).toBe(200);
    expect(addRes.body.result).toBe(20);

    const divZeroRes = await request(app)
      .post('/api/calculator/divide')
      .set('Authorization', `Bearer ${token}`)
      .send({ a: 9, b: 0 });
    expect(divZeroRes.status).toBe(400);
    expect(divZeroRes.body.error).toMatch(/divide by zero/i);

    const historyRes = await request(app)
      .get('/api/calculator/history')
      .set('Authorization', `Bearer ${token}`);
    expect(historyRes.status).toBe(200);
    expect(historyRes.body.count).toBe(3);

    const firstId = historyRes.body.history[0].id as string;
    const delOneRes = await request(app)
      .delete(`/api/calculator/history/${firstId}`)
      .set('Authorization', `Bearer ${token}`);
    expect(delOneRes.status).toBe(200);

    const clearRes = await request(app)
      .delete('/api/calculator/history')
      .set('Authorization', `Bearer ${token}`);
    expect(clearRes.status).toBe(200);

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`);
    expect(logoutRes.status).toBe(200);

    const afterLogoutRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);
    expect(afterLogoutRes.status).toBe(401);
  });
});
