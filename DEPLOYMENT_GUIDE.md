# Production Cloud Deployment Guide
## KEYRUSH — Global Multiplayer Typing Esports & Competition Platform

This guide provides exhaustive, battle-tested instructions for deploying KEYRUSH to production cloud infrastructure:
- **Backend API & WebSocket Gateway**: Deployed on [Railway](https://railway.app)
- **Frontend Esports Web App**: Deployed on [Netlify](https://netlify.com) or [Railway](https://railway.app)
- **Database**: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) (M10+ Replica Set)
- **Cache & Ephemeral Pub/Sub**: [Upstash](https://upstash.com) or Railway Redis

---

## 1. Cloud Architecture Map

```
┌────────────────────────────────┐         ┌────────────────────────────────┐
│   Netlify / Railway Frontend   │         │    Railway NestJS Backend      │
│     (Next.js 15 App Router)    │◄───────►│    (API + Socket.IO Server)    │
│    https://keyrush.netlify.app │  WSS /  │  https://keyrush-api.up.railway│
└────────────────────────────────┘  HTTPS  └───────────────┬────────────────┘
                                                           │
                                        ┌──────────────────┴──────────────────┐
                                        ▼                                     ▼
                        ┌───────────────────────────────┐     ┌───────────────────────────────┐
                        │     MongoDB Atlas (M10+)      │     │      Managed Redis Service    │
                        │    (mongodb+srv://...)        │     │       (rediss://...)          │
                        │    Persistent Collections     │     │   Ephemeral Room & Pub/Sub    │
                        └───────────────────────────────┘     └───────────────────────────────┘
```

---

## 2. Infrastructure Setup (Step-by-Step)

### Step 2.1: MongoDB Atlas Configuration
1. Log in to [MongoDB Atlas](https://cloud.mongodb.com).
2. Create a new Cluster (e.g., `keyrush-production` on AWS/GCP).
3. **Database Access**: Create a dedicated database user (e.g. `keyrush_prod_user`) with `readWriteAnyDatabase` privileges.
4. **Network Access**: Add `0.0.0.0/0` (allow all cloud IP addresses) or configure IP peering/Railway static outbound IPs.
5. Obtain the **SRV Connection String**:
   ```
   mongodb+srv://keyrush_prod_user:<PASSWORD>@cluster0.abcde.mongodb.net/keyrush?retryWrites=true&w=majority
   ```

### Step 2.2: Managed Redis Configuration
1. Create a Redis instance on **Upstash** or deploy a **Redis** service in Railway.
2. If using Upstash: Copy the `rediss://...` connection string with TLS enabled.
3. If using Railway: Add Redis from the Railway template gallery; Railway will automatically provide `${{Redis.REDIS_URL}}`.

---

## 3. Backend Deployment on Railway

### 3.1 Railway Monorepo Setup
1. In Railway, click **New Project** -> **Deploy from GitHub repo** -> Select `keyrush`.
2. Under **Service Settings**:
   - **Root Directory**: `/backend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `node dist/main.js`
   - **Healthcheck Path**: `/health`
   - **Healthcheck Timeout**: `100` seconds

### 3.2 Backend Environment Variables
In Railway's **Variables** tab, configure the following:

| Variable Name | Production Value Example | Purpose |
|---|---|---|
| `NODE_ENV` | `production` | Enables production optimizations and security rules |
| `PORT` | `4000` (or Railway default `$PORT`) | Server listening port |
| `MONGODB_URI` | `mongodb+srv://user:pass@cluster.mongodb.net/keyrush?retryWrites=true&w=majority` | Atlas persistent store |
| `REDIS_URL` | `rediss://default:pass@redis-endpoint:6379` | Managed Redis cluster connection |
| `CORS_ORIGIN` | `https://keyrush.netlify.app,https://keyrush-frontend.up.railway.app` | Allowed frontend domains |
| `JWT_SECRET` | `64_char_cryptographically_secure_random_string` | Signs 15-minute access tokens |
| `JWT_REFRESH_SECRET` | `64_char_cryptographically_secure_random_string` | Signs 7-day refresh tokens |
| `RATE_LIMIT_MAX` | `180` | Max API requests per minute per IP |
| `MIN_MULTIPLAYER_PLAYERS` | `2` | Mandatory game rule 3.1 |
| `MAX_MULTIPLAYER_PLAYERS` | `7` | Mandatory game rule 3.1 |
| `MIN_EVENT_PARTICIPANTS` | `20` | Mandatory game rule 3.2 |
| `MAX_EVENT_PARTICIPANTS` | `300` | Mandatory game rule 3.2 |

### 3.3 Verification
Once deployed, open:
`https://<YOUR-BACKEND-URL>/health`
Expected JSON output:
```json
{
  "status": "UP",
  "database": { "name": "MongoDB", "status": "CONNECTED" },
  "redis": { "connected": true, "mode": "REDIS_CLUSTER" }
}
```

---

## 4. Frontend Deployment on Netlify / Railway

### Option A: Netlify Deployment
1. Log in to [Netlify](https://app.netlify.com) and click **Add new site** -> **Import an existing project**.
2. Connect your GitHub repository:
   - **Base directory**: `frontend`
   - **Build command**: `npm run build`
   - **Publish directory**: `frontend/.next`
3. In **Site Configuration** -> **Environment variables**, set:

| Variable Name | Value |
|---|---|
| `NEXT_PUBLIC_API_URL` | `https://<YOUR-RAILWAY-BACKEND>/api/v1` |
| `NEXT_PUBLIC_SOCKET_URL` | `https://<YOUR-RAILWAY-BACKEND>` |
| `NEXT_PUBLIC_SITE_URL` | `https://<YOUR-NETLIFY-DOMAIN>.netlify.app` |

### Option B: Railway Monorepo Deployment
1. Add a second service in your Railway project connected to the same repository.
2. Under **Service Settings**:
   - **Root Directory**: `/frontend`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start -- -p $PORT`
   - **Healthcheck Path**: `/`
3. Set the environment variables:
   - `NEXT_PUBLIC_API_URL=https://<YOUR-RAILWAY-BACKEND>/api/v1`
   - `NEXT_PUBLIC_SOCKET_URL=https://<YOUR-RAILWAY-BACKEND>`

---

## 5. Custom Domain & SSL Configuration

1. In Railway or Netlify, open **Custom Domains**.
2. Add your apex and subdomains:
   - Frontend: `keyrush.io` (or `app.keyrush.io`) -> CNAME pointing to Netlify / Railway.
   - Backend: `api.keyrush.io` -> CNAME pointing to Railway backend domain.
3. Automated Let's Encrypt certificates are provisioned within 5 minutes.
4. Ensure `CORS_ORIGIN` in backend environment includes `https://keyrush.io` and `https://app.keyrush.io`.

---

## 6. Health Checks, Rollbacks & Troubleshooting

### Health Check Endpoints
- Root: `GET /health` (Returns HTTP 200 with database & redis connectivity).
- API: `GET /api/v1/health`

### Zero-Downtime Rollback Procedure
1. In Railway or Netlify, navigate to **Deployments**.
2. Identify the last healthy commit SHA.
3. Click **Redeploy** or **Rollback to this deployment**. Rollback takes < 30 seconds.

### Troubleshooting Common Issues

#### 1. WebSocket connection error (`race:error: AUTH_FAILED`)
- Cause: JWT token expired or client handshake headers missing.
- Solution: Ensure client refreshes token via `POST /auth/refresh` before calling `getRacingSocket()`.

#### 2. CORS blocked by browser
- Cause: Frontend URL is not in the backend's `CORS_ORIGIN` environment variable.
- Solution: Update backend `CORS_ORIGIN` on Railway to include the exact frontend domain (including protocol `https://` without trailing slash).

#### 3. MongoDB connection timeout on Atlas
- Cause: Atlas Network Access IP Whitelist blocking Railway egress.
- Solution: In MongoDB Atlas Network Access, verify that `0.0.0.0/0` is allowed or configure Railway static IP proxy.
