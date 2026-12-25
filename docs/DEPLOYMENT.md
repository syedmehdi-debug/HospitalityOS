# Hospitality OS — Local Run & Production Deployment Guide

## 1. Local Docker Compose Deployment
```bash
cp .env.example .env
# Populate POSTGRES_PASSWORD, FIELD_ENCRYPTION_KEY, OTA_WEBHOOK_SECRET, and SUPER_ADMIN_EMAIL
docker compose up --build -d
```
- Web & API: `http://localhost:80` (via Nginx) or `http://localhost:3000`
- Health check: `GET /api/health`
- Seed 10,000+ realistic records: `npx tsx src/db/seed-data.ts` (or click **Seed 10,000+ Records** inside the Super Admin panel)

## 2. Cloud Deployment Options
- **Google Cloud Run + Cloud SQL (Recommended)**:
  - Attach your Cloud SQL PostgreSQL instance via Unix socket (`/app/cloudsql/...`).
  - Set `SQL_HOST`, `SQL_USER`, `SQL_PASSWORD`, `SQL_DB_NAME`, `FIELD_ENCRYPTION_KEY`, `OTA_WEBHOOK_SECRET`, and `SUPER_ADMIN_EMAIL` in Secret Manager.
- **AWS (ECS Fargate + RDS PostgreSQL + ElastiCache Redis)**:
  - Build container via `.github/workflows/deploy.yml`, push to ECR, and deploy behind ALB with ACM TLS.
- **Vercel / Railway + Supabase**:
  - Provision PostgreSQL on Supabase/Railway, run `npx drizzle-kit push --config=src/db/drizzle.config.ts --force`, and run `npx tsx src/db/seed-data.ts`.

## 3. Automated Backups & Monitoring
- Enable automated daily PostgreSQL snapshots with 14–30 day retention and point-in-time recovery.
- Monitor `/api/health` uptime, HTTP 5xx error rates, database connection pool saturation, and Night Audit completion logs.
