# Multi-stage Dockerfile for single-service Railway deployment (ADR-021 addendum).
# Builds the standalone frontend/ and backend/ packages and serves both the
# /api/v1 Express REST API and the prebuilt Vite React SPA from one container.

FROM node:22-slim AS frontend-builder
WORKDIR /build/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL
RUN npm run build

FROM node:22-slim AS backend-builder
WORKDIR /build/backend
COPY backend/package.json backend/package-lock.json ./
RUN npm ci
COPY backend/ ./
RUN npm run build && npm prune --omit=dev

FROM node:22-slim AS runtime
WORKDIR /app/backend
ENV NODE_ENV=production
ENV FRONTEND_DIST_DIR=/app/frontend/dist

COPY --from=backend-builder /build/backend/package.json ./
COPY --from=backend-builder /build/backend/node_modules ./node_modules
COPY --from=backend-builder /build/backend/dist ./dist
COPY --from=backend-builder /build/backend/drizzle ./drizzle
COPY --from=frontend-builder /build/frontend/dist /app/frontend/dist

EXPOSE 4000

CMD ["sh", "-c", "node dist/db/migrate.js && node dist/db/seed.js && (if [ \"$SEED_DEMO\" = \"true\" ]; then node dist/db/seedDemo.js; fi) && node dist/server.js"]
