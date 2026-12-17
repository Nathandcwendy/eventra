# Eventra — Railway Deployment Guide (ADR-021)

Deploy **Eventra** in a single Railway project with three services: **MySQL**, **Backend (`backend/`)**, and **Frontend (`frontend/`)**.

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
