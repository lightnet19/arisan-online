# DEPLOYMENT - Rencana Deployment Aplikasi Arisan Digital

## 1. Environment
* Development: lokal dan internal (Docker Compose).
* Staging: identik dengan production untuk validasi akhir.
* Production: layanan live dengan monitoring dan backup.

## 2. Infrastruktur
### 2.1 Frontend
* Deploy via Docker container (Node.js 20, Next.js server).
* Atau deploy langsung ke Vercel.
* Multi-stage build: `Dockerfile.frontend`.

### 2.2 Backend
* Deploy via Docker container (Node.js 20, Express).
* Multi-stage build: `Dockerfile.backend`.
* Bisa deploy ke Railway / Render / Cloud Run.

### 2.3 Database
* PostgreSQL 16 (via Docker atau managed service).
* Backup otomatis dan retensi backup.
* Connection pooling via `pg` default pool.

### 2.4 Storage
* File KYC disimpan di `backend/uploads/` (local volume Docker).
* Untuk production: migrasi ke S3/GCS.

### 2.5 Payment Integrations
* Simpan credentials payment gateway di secret manager / GitHub Secrets.
* Gunakan webhook endpoint yang dapat diakses publik tapi tervalidasi.

## 3. CI/CD Pipeline
* **CI** (`.github/workflows/ci.yml`): lint → test → build images — pada setiap push/PR.
  - Backend: Jest unit + integration tests.
  - Frontend: lint + build.
  - Docker: build image verify.
* **Deploy Staging** (`.github/workflows/deploy.yml`): auto-deploy saat push ke `staging`.
  - Backend ke Railway.
  - Frontend ke Vercel (preview).
* **Deploy Production**: manual via GitHub Release.
  - Build & push Docker images ke GHCR.
  - Deploy ke Cloud Run.

## 4. Docker Setup
```bash
# Build dan jalankan semua service
docker compose up --build

# Atau build individual
docker build -f Dockerfile.backend -t arisan-backend ./backend
docker build -f Dockerfile.frontend -t arisan-frontend ./frontend
```

### Docker Compose Services
| Service | Container | Port | Depends On |
|---------|-----------|------|------------|
| `postgres` | arisan-db | 5432 | — |
| `backend` | arisan-backend | 4000 | postgres (health check) |
| `frontend` | arisan-frontend | 3000 | backend |

### Environment Variables (Docker)
```bash
# Backend
DATABASE_URL=postgresql://arisan_user:arisan_password@postgres:5432/arisan
JWT_SECRET=change_this_secret_in_production
PAYMENT_PROVIDER=mock

# Frontend
NEXT_PUBLIC_API_URL=http://localhost:4000
```

## 5. Deployment Steps
1. Build frontend (`npm run build`).
2. Build backend (`npm run build`).
3. Migrasi database / schema (`psql -f database/schema.sql`).
4. Build Docker images.
5. Deploy backend service.
6. Deploy frontend.
7. Verifikasi smoke tests.

## 6. Rollback Strategy
* Simpan artifact build setiap deploy (Docker image tags).
* Jika error kritis, rollback ke deployment sebelumnya.
* Database migration: gunakan `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` (idempotent).

## 7. Monitoring & Observability
* Setup logging untuk backend dan gateway (format JSON).
* Monitoring uptime via BetterStack / UptimeRobot.
* Error tracking via Sentry (opsional).
* Alert pada error rate, failed login, payment failure.

## 8. Backup & Recovery
* Backup database harian (pg_dump).
* Restore test di environment staging secara berkala.
* File KYC di volume Docker — backup terpisah.

## 9. Security Deployment
* Gunakan HTTPS untuk semua environment.
* GitHub Secrets untuk API keys dan JWT secret.
* Harden service exposure: hanya endpoint publik diperlukan.
* Gunakan WAF jika tersedia.

## 10. Deployment Checklist
- [ ] Konfigurasi environment variables benar.
- [ ] Secret payment gateway dan storage tersedia.
- [ ] Database schema sudah dijalankan (`schema.sql`).
- [ ] `npm test` backend: all tests passing.
- [ ] `npm run build` frontend: no errors.
- [ ] `docker compose up --build` starts successfully.
- [ ] Smoke test: landing page, login, dashboard.
- [ ] Notifikasi deploy dikirim.
