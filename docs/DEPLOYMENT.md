# Eventra — Railway Deployment Guide (ADR-021)

Deploy **Eventra** on **Railway** in either of two supported topologies:
- **Option A — Combined Single-Service + MySQL (Active Live Deployment, ADR-021 Addendum):** Uses root [`Dockerfile`](../Dockerfile) + root [`railway.json`](../railway.json) so Express serves `/api/v1/*`, `/health`, and the prebuilt Vite SPA (`FRONTEND_DIST_DIR=/app/frontend/dist`) on one Railway app service alongside Railway **MySQL** (fits within Railway's 5-service Free Plan).
- **Option B — 3-Service Split (`MySQL` + `backend/` + `frontend/`):** Uses [`backend/railway.json`](../backend/railway.json) and [`frontend/railway.json`](../frontend/railway.json) to run frontend and backend as separate Railway services.

### Live Production URLs
- **Live Web App (SPA + API):** https://eventra-web-production-c07d2572.up.railway.app
- **Health Check:** https://eventra-web-production-c07d2572.up.railway.app/health
- **GitHub Repository:** https://github.com/Nathandcwendy/eventra

---

## Option A: Combined Single-Service Deployment (Active)
1. Provision **MySQL** and an app service (`eventra-web`) inside your Railway project, and generate a public domain for `eventra-web`.
2. Set these variables on `eventra-web`:
   - `NODE_ENV=production`
   - `DATABASE_URL=${{MySQL.MYSQL_URL}}`
   - `JWT_SECRET=<strong 64+ hex secret>`
   - `JWT_EXPIRES_IN=1d`
   - `CORS_ORIGIN=https://<your-domain>`
   - `VITE_API_BASE_URL=https://<your-domain>`
   - `FRONTEND_DIST_DIR=/app/frontend/dist`
   - `SEED_DEMO=true` *(optional: seeds demo organisers, attendee, events & sample reservation idempotently on boot)*
3. Deploy from repo root via Railway CLI (`railway up --service eventra-web --environment production --ci`) or connect the GitHub repository with root directory `/`.

---

## Option B: 3-Service Split Deployment

## 1. Create the Railway Project & MySQL Database
1. Sign in to [Railway](https://railway.com) and click **New Project → Add MySQL**.
2. Wait for the MySQL service to become healthy. Railway exposes its connection string as `MYSQL_URL`.

## 2. Deploy the Backend Service (`backend/`)
1. Click **+ New → GitHub Repo** and select your Eventra repository.
2. Open **Settings → Source → Root Directory** and set it to:
   ```text
   backend
   ```
   Railway automatically detects [`backend/railway.json`](../backend/railway.json), which builds TypeScript (`npm ci && npm run build`) and starts with `npm run db:migrate && npm run db:seed && npm start`, exposing health checks on `/health`.
3. Open **Variables** and configure:
   | Variable | Value |
   | :--- | :--- |
   | `NODE_ENV` | `production` |
   | `DATABASE_URL` | `${{MySQL.MYSQL_URL}}` |
   | `JWT_SECRET` | Strong random 64+ hex secret (generate via `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`) |
   | `JWT_EXPIRES_IN` | `1d` |
   | `CORS_ORIGIN` | Your deployed Frontend Railway URL (e.g. `https://eventra-web.up.railway.app`) |
   | `SEED_ADMIN_EMAIL` | Your production admin email |
   | `SEED_ADMIN_PASSWORD` | Strong production admin password |
   | `SEED_ADMIN_NAME` | `Eventra Admin` |
   | `CLOUDINARY_CLOUD_NAME` *(optional)* | Your Cloudinary cloud name (enables file uploads) |
   | `CLOUDINARY_API_KEY` *(optional)* | Your Cloudinary API key |
   | `CLOUDINARY_API_SECRET` *(optional)* | Your Cloudinary API secret |
4. Under **Settings → Networking**, click **Generate Domain** and verify `https://<your-backend-domain>/health` returns:
   ```json
   { "status": "ok", "service": "eventra-backend" }
   ```
5. *(Optional)* To populate sample events/organisers for a live demo, run `npm run db:seed:demo` once via Railway CLI (`railway run npm run db:seed:demo`).

## 3. Deploy the Frontend Service (`frontend/`)
1. In the same Railway project, click **+ New → GitHub Repo** and select the Eventra repository again.
2. Set **Settings → Source → Root Directory** to:
   ```text
   frontend
   ```
   Railway reads [`frontend/railway.json`](../frontend/railway.json), builds Vite (`npm ci && npm run build`), and runs `npm start` (`scripts/serve-spa.mjs`) with automatic SPA history fallback so deep links like `/events/173475` reload cleanly.
3. Add the build/runtime variable under **Variables**:
   | Variable | Value |
   | :--- | :--- |
   | `VITE_API_BASE_URL` | `https://<your-backend-domain>` (no trailing slash) |
4. Generate a public domain under **Settings → Networking**, then copy that exact URL back into the Backend service's `CORS_ORIGIN` variable and redeploy Backend if needed.

## 4. End-to-End Live Verification Checklist
- [ ] `GET https://<backend>/health` returns `200 OK`
- [ ] Frontend `/` loads categories and published events from MySQL
- [ ] Register as an organiser, create a draft event + ticket tier, publish it
- [ ] Register/sign in as an attendee, book tickets, confirm `EVT-XXXXXX` reference appears in `/bookings`
- [ ] Refresh `/events/<id>` directly in the browser to confirm SPA fallback routing works
- [ ] Sign in as admin to confirm `/admin` loads live platform metrics
