# Calculator Backend REST API

A RESTful calculator backend built with **Node.js**, **Express**, and **TypeScript**, featuring JWT authentication (registration, case-sensitive login, and server-side token revocation on logout), a custom Shunting-Yard math engine (no `eval()`), per-user 24-hour calculation history, and automated Supertest integration tests.

## Live Deployed URL
https://(https://mahi-calculator-backend.onrender.com)

## API Endpoints

### Health & Info
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/` | Public | API overview and available routes |
| `GET` | `/health` | Public | Server health check |

### Authentication
| Method | Endpoint | Auth | Body / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | `{ "email", "password", "confirmPassword"? }` — Min 8 chars, 1 uppercase, 1 lowercase, 1 symbol |
| `POST` | `/api/auth/login` | Public | `{ "email", "password" }` — Returns signed Bearer JWT |
| `POST` | `/api/auth/logout` | Bearer JWT | Revokes the active JWT server-side |
| `GET` | `/api/auth/me` | Bearer JWT | Returns current authenticated user profile |

### Calculator & History
| Method | Endpoint | Auth | Body / Notes |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/calculator/calculate` | Bearer JWT | `{ "expression": "(2 + 3) * 4" }` — Supports precedence, parentheses, unary `-`, `%`, implicit multiplication |
| `POST` | `/api/calculator/add` | Bearer JWT | `{ "a": 10, "b": 5 }` |
| `POST` | `/api/calculator/subtract` | Bearer JWT | `{ "a": 10, "b": 5 }` |
| `POST` | `/api/calculator/multiply` | Bearer JWT | `{ "a": 10, "b": 5 }` |
| `POST` | `/api/calculator/divide` | Bearer JWT | `{ "a": 10, "b": 5 }` (rejects `b = 0`) |
| `GET` | `/api/calculator/history` | Bearer JWT | Lists active calculations from the last 24 hours |
| `DELETE` | `/api/calculator/history/:id` | Bearer JWT | Deletes one history entry |
| `DELETE` | `/api/calculator/history` | Bearer JWT | Clears all history for the current user |

## Quick Test Example (`curl`)
```bash
# 1. Register
curl -X POST https://<mahi-calculator-backend>[.onrender.com/api/auth/register](https://.onrender.com/api/auth/register) \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"Calc@2026","confirmPassword":"Calc@2026"}'

# 2. Login (copy the returned "token")
curl -X POST https://<mahi-calculator-backend>[.onrender.com/api/auth/login](https://.onrender.com/api/auth/login) \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@example.com","password":"Calc@2026"}'

# 3. Calculate
curl -X POST https://<mahi-calculator-backend>[.onrender.com/api/calculator/calculate](https://.onrender.com/api/calculator/calculate) \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"expression":"(12 + 8) * 3"}'

# 4. Logout (revokes token immediately)
curl -X POST https://<mahi-calculator-backend>[.onrender.com/api/auth/logout](https://.onrender.com/api/auth/logout) \
  -H "Authorization: Bearer <TOKEN>"
