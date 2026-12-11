# KEYRUSH — Production Deployment Guide
**Classification:** DevOps & Operations  
**Target Environment:** Docker Compose / Linux VM / Cloud Platforms (Railway, Render, AWS, GCP)  
**Version:** 1.0.0 Production  

---

## 1. Architecture Overview

KEYRUSH operates as two decoupled services:
- **Backend (`NestJS`):** High-throughput HTTP API and WebSocket server (Socket.IO) with Redis distributed locking and MongoDB persistence.
- **Frontend (`Next.js 15`):** Optimized React Server Components, client-side esports UI, Phaser 3 racing canvas, and real-time Socket.IO client.
- **Data Tier:** MongoDB 7.0+ (primary document store) and Redis 7.0+ (distributed mutex locks, pub/sub, active room presence).

```mermaid
flowchart TD
    Client["Client Browser (Desktop / Mobile)"]
    Nginx["Reverse Proxy (Nginx / Cloudflare)"]
    FE["Next.js Frontend (Port 3000)"]
    BE["NestJS Backend & Gateway (Port 4000)"]
    Redis[("Redis 7.2 (Port 6379)")]
    Mongo[("MongoDB 7.0 (Port 27017)")]

    Client -->|HTTPS :443| Nginx
    Nginx -->|HTTP :3000| FE
    Nginx -->|REST /api/v1| BE
    Nginx -->|WSS /socket.io| BE
    BE -->|Locks / Presence| Redis
    BE -->|Persistence| Mongo
```

---

## 2. Infrastructure Prerequisites

| Component | Minimum Version | Recommended Specs |
| :--- | :--- | :--- |
| **Node.js** | `v20.x LTS` or `v22.x LTS` | 2+ vCPU, 4GB RAM |
| **MongoDB** | `7.0+` | WiredTiger engine, Replica Set for production |
| **Redis** | `7.0+ Alpine` | In-memory persistence (AOF/RDB enabled) |
| **Docker** | `24.0+` | Docker Compose v2 |

---

## 3. Production Environment Configuration

Create a secure `.env` file for the backend.

> [!IMPORTANT]
> The backend features a fail-fast environment validator (`backend/src/common/config/env.validator.ts`). If `NODE_ENV=production` and any of `JWT_SECRET`, `JWT_REFRESH_SECRET`, or `MONGODB_URI` are missing, weak (< 32 characters), or if Redis is unreachable, the application **refuses to start**.

### Generate Production Cryptographic Keys

Run in your terminal to generate cryptographically secure 64-character hex strings:

```bash
# Generate JWT Secrets & Certificate Signing Secret
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### Production `backend/.env`

```ini
NODE_ENV=production
PORT=4000
API_PREFIX=api/v1
CORS_ORIGIN=https://keyrush.io,https://www.keyrush.io

# MongoDB (Use Replica Set for multi-document transaction support)
MONGODB_URI=mongodb+srv://keyrush_admin:<STRONG_PASSWORD>@cluster.mongodb.net/keyrush?retryWrites=true&w=majority

# Redis (Mandatory in production)
REDIS_URL=redis://default:<REDIS_PASSWORD>@redis-cluster.internal:6379

# Cryptographic Keys (Generated above - min 32 chars)
JWT_SECRET=<64_CHAR_HEX_KEY>
JWT_EXPIRATION=15m
JWT_REFRESH_SECRET=<64_CHAR_HEX_KEY_DISTINCT>
JWT_REFRESH_EXPIRATION=7d
TOTP_ENCRYPTION_KEY=<64_CHAR_HEX_KEY>
CERTIFICATE_SIGNING_SECRET=<64_CHAR_HEX_KEY>

# Optional Integrations
OPENAI_API_KEY=sk-...
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=<SENDGRID_API_KEY>
EMAIL_FROM=support@keyrush.io

# Limits Enforcement
MIN_MULTIPLAYER_PLAYERS=2
MAX_MULTIPLAYER_PLAYERS=7
MIN_EVENT_PARTICIPANTS=20
MAX_EVENT_PARTICIPANTS=300
```

### Production `frontend/.env.production`

```ini
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://api.keyrush.io/api/v1
NEXT_PUBLIC_SOCKET_URL=https://api.keyrush.io
NEXT_PUBLIC_APP_NAME="KEYRUSH"
NEXT_PUBLIC_SITE_URL=https://keyrush.io
```

---

## 4. Method A — Docker Compose Deployment (Recommended)

1. **Clone the repository:**
   ```bash
   git clone https://github.com/Farhadmu/keyrush.git /var/www/keyrush
   cd /var/www/keyrush
   ```

2. **Configure environment:**
   Create `.env` in the root directory containing `JWT_SECRET`, `JWT_REFRESH_SECRET`, `CERTIFICATE_SIGNING_SECRET`, and `TOTP_ENCRYPTION_KEY`.

3. **Build and launch containers:**
   ```bash
   docker compose up -d --build
   ```

4. **Verify container health:**
   ```bash
   docker compose ps
   docker compose logs -f keyrush-backend
   ```
   Both backend and frontend containers include built-in `HEALTHCHECK` instructions that verify HTTP status every 30 seconds.

---

## 5. Method B — Standalone Cloud Platform (Railway / Render / AWS)

### Backend Deployment (NestJS)
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `node dist/main.js`
- **Health Check Path:** `/health`
- **Port:** `4000` (or `$PORT` variable injected by cloud provider)
- **Attach Add-ons:** Provision MongoDB Atlas and Redis instances and bind `MONGODB_URI` and `REDIS_URL`.

### Frontend Deployment (Next.js)
- **Build Command:** `npm ci && npm run build`
- **Start Command:** `npm run start`
- **Port:** `3000`
- **Environment Variables:** Set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SOCKET_URL` to point to the backend public domain.

---

## 6. Reverse Proxy & SSL Configuration (Nginx)

When deploying behind an Nginx reverse proxy on a Linux VM, configure SSL termination and WebSocket upgrade headers:

```nginx
# API & WebSocket Gateway (NestJS)
server {
    listen 443 ssl http2;
    server_name api.keyrush.io;

    ssl_certificate /etc/letsencrypt/live/api.keyrush.io/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/api.keyrush.io/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;

        # WebSocket support (Crucial for Socket.IO multiplayer)
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";

        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Timeouts for persistent WebSocket connections
        proxy_read_timeout 86400s;
        proxy_send_timeout 86400s;
    }
}

# Web Application (Next.js)
server {
    listen 443 ssl http2;
    server_name keyrush.io www.keyrush.io;

    ssl_certificate /etc/letsencrypt/live/keyrush.io/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/keyrush.io/privkey.pem;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

---

## 7. Database Indexes & Maintenance

The application automatically registers required MongoDB compound and unique indexes upon startup:
- `users`: `{ email: 1 }`, `{ username: 1 }`
- `sessions`: `{ tokenHash: 1 }`, `{ expiresAt: 1 }` (TTL index)
- `competition_registrations`: `{ competitionId: 1, userId: 1 }` (Unique compound index)
- `certificates`: `{ certificateId: 1 }` (Unique), `{ competitionId: 1 }`
- `tournament_matches`: `{ competitionId: 1, roundNumber: 1, matchNumber: 1 }`

---

## 8. Verification & Sanity Checks

After deployment, perform the following smoke tests:
1. **Health Check:** `curl -f https://api.keyrush.io/health` $\rightarrow$ `{"status":"ok","info":{"database":{"status":"up"}}}`
2. **WebSocket Handshake:** Navigate to `https://keyrush.io/multiplayer` and verify socket connected status in console.
3. **Practice Mode:** Visit `https://keyrush.io/practice` and complete a typing sprint.
4. **Certificate Verification:** Open `/certificates/:id` and confirm the cryptographic verification badge displays authentic signature validation.

