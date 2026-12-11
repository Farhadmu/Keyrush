# KEYRUSH — Environment Variables Specification
## Production & Development Configuration Reference

This document provides the definitive configuration template for deploying and operating the **KEYRUSH** platform.

> **Production Security Rule**:
> When `NODE_ENV=production`, the application uses a fail-fast validator (`backend/src/common/config/env.validator.ts`). If required production secrets are missing, have fallback values, or are shorter than 32 characters, the NestJS process exits immediately with a fatal error code.

---

## 1. Backend Service (`backend/.env`)

| Variable | Required in Prod | Default (Dev) | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Yes | `development` | Environment mode (`development`, `test`, `production`). |
| `PORT` | No | `4000` | Port for the NestJS HTTP/WebSocket server. |
| `API_PREFIX` | No | `api/v1` | Global API prefix for REST endpoints. |
| `CORS_ORIGIN` | Yes | `http://localhost:3000` | Allowed origins (comma-separated for multiple domains). |
| `MONGODB_URI` | Yes | `mongodb://localhost:27017/keyrush` | MongoDB connection string. Strict requirement in production. |
| `REDIS_HOST` | Yes* | `localhost` | Redis server hostname (*or use `REDIS_URL`). Required in production. |
| `REDIS_PORT` | No | `6379` | Redis server port. |
| `REDIS_PASSWORD` | No | *(empty)* | Optional Redis authentication password. |
| `REDIS_URL` | Yes* | *(empty)* | Full Redis URI (e.g. `redis://default:pass@host:6379`). Alternative to host/port. |
| `JWT_SECRET` | Yes | *(Dev random)* | Access token signing secret (must be ≥ 32 characters in production). |
| `JWT_EXPIRATION` | No | `15m` | Lifetime of short-lived access tokens (e.g. `15m`, `1h`). |
| `JWT_REFRESH_SECRET`| Yes | *(Dev random)* | Refresh token signing secret (must be ≥ 32 characters and distinct from `JWT_SECRET`). |
| `JWT_REFRESH_EXPIRATION`| No | `7d` | Lifetime of refresh tokens (e.g. `7d`, `30d`). |
| `TOTP_ENCRYPTION_KEY`| Yes | *(Dev random)* | 32-byte hex key (64 hex chars) for AES-256-GCM encryption of TOTP secrets at rest. |
| `CERTIFICATE_SIGNING_SECRET`| Yes | *(Dev random)* | HMAC-SHA256 signing secret for official tournament certificates (≥ 32 chars). |
| `OPENAI_API_KEY` | No | *(empty)* | Optional API key for LLM-based typing telemetry insights and coaching. |
| `SMTP_HOST` | No | *(empty)* | SMTP host for email verification and password reset workflows. |
| `SMTP_PORT` | No | `587` | SMTP port. |
| `SMTP_USER` | No | *(empty)* | SMTP username. |
| `SMTP_PASS` | No | *(empty)* | SMTP password. |
| `EMAIL_FROM` | No | `noreply@keyrush.io` | Default sender email address. |
| `MIN_MULTIPLAYER_PLAYERS` | No | `2` | Minimum participants per multiplayer race (Server enforced). |
| `MAX_MULTIPLAYER_PLAYERS` | No | `7` | Maximum participants per multiplayer race (Server enforced: 8th rejected). |
| `MIN_EVENT_PARTICIPANTS` | No | `20` | Minimum registered racers required to start an official tournament. |
| `MAX_EVENT_PARTICIPANTS` | No | `300` | Maximum participants in an official tournament (Concurrency-safe atomic reservation). |

### Example `backend/.env` for Development

```ini
NODE_ENV=development
PORT=4000
API_PREFIX=api/v1
CORS_ORIGIN=http://localhost:3000

MONGODB_URI=mongodb://localhost:27017/keyrush
REDIS_HOST=localhost
REDIS_PORT=6379

JWT_SECRET=dev_jwt_secret_min_32_characters_long_12345
JWT_EXPIRATION=15m
JWT_REFRESH_SECRET=dev_jwt_refresh_secret_min_32_characters_12345
JWT_REFRESH_EXPIRATION=7d
TOTP_ENCRYPTION_KEY=0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef
CERTIFICATE_SIGNING_SECRET=dev_cert_signing_secret_min_32_chars_12345

MIN_MULTIPLAYER_PLAYERS=2
MAX_MULTIPLAYER_PLAYERS=7
MIN_EVENT_PARTICIPANTS=20
MAX_EVENT_PARTICIPANTS=300
```

---

## 2. Frontend Service (`frontend/.env.local`)

| Variable | Required in Prod | Default | Description |
| :--- | :--- | :--- | :--- |
| `NEXT_PUBLIC_API_URL` | Yes | `http://localhost:4000/api/v1` | Public REST API base URL reachable by client browsers. |
| `NEXT_PUBLIC_SOCKET_URL` | Yes | `http://localhost:4000` | Public WebSocket endpoint for real-time race lobbies. |
| `NEXT_PUBLIC_APP_NAME` | No | `KEYRUSH` | Brand name displayed across navigation and meta tags. |
| `NEXT_PUBLIC_SITE_URL` | Yes | `http://localhost:3000` | Canonical production domain URL for OpenGraph and metadata. |

### Example `frontend/.env.local` for Development

```ini
NEXT_PUBLIC_API_URL=http://localhost:4000/api/v1
NEXT_PUBLIC_SOCKET_URL=http://localhost:4000
NEXT_PUBLIC_APP_NAME="KEYRUSH"
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```
