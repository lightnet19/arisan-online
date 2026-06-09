# ARCHITECTURE - Arsitektur Aplikasi Arisan Digital

## 1. Overview
Arsitektur aplikasi terbagi menjadi tiga lapisan utama:
1. Frontend Web (Next.js + TailwindCSS)
2. Backend API (Node.js + Express atau NestJS)
3. Database relasional (PostgreSQL)

Sistem juga terintegrasi dengan layanan eksternal:
* Payment Gateway (Midtrans / Xendit / Tripay)
* Object Storage (AWS S3 / GCS)
* Email / Notification provider

## 2. Komponen Utama
### 2.1 Frontend
* Next.js untuk rendering halaman, routing, dan API routes minimal.
* TailwindCSS untuk styling responsif.
* **Shared API helper** (`frontend/utils/api.ts`): `apiGet`, `apiPost`, `apiPatch`, `apiUpload` — otomatis inject JWT token dan unwrap response `{ success: true, data: ... }`. Juga auto-refresh token pada 401 via `POST /api/auth/refresh`.
* **Auth token management**: `accessToken` (30m) + `refreshToken` (7d) disimpan di localStorage, auto-refresh interceptor.
* Komponen global: `Layout.tsx` (navbar, KYC badge, mobile menu, footer), `Skeleton.tsx`, `ConfirmModal.tsx`, `Toast.tsx` (context-based notification), `ErrorBoundary.tsx` (class-based fallback), `Pagination.tsx` (reusable page navigation), `EmptyState.tsx`, `ErrorState.tsx`, `SEOHead.tsx` (meta tags + Open Graph), `FormField.tsx` (inline validation), `PasswordStrength.tsx` (real-time indicator), `LotteryVerification.tsx` (dynamically imported SHA-256 verification).
* **SEO**: Setiap halaman punya `<SEOHead>` dengan title unik, meta description, Open Graph + Twitter Cards. `robots.txt` dan `sitemap.xml`.
* **Toast notifications**: `useToast()` hook di komponen manapun — success/error/info/warning, auto-dismiss, stacked.
* **Accessibility**: Skip link ("Lompat ke konten utama"), `:focus-visible` ring, ARIA labels (`aria-expanded`, `aria-label`, `aria-describedby`).
* **Performance**: Dynamic import untuk `LotteryVerification` (Web Crypto API), `React.memo` untuk `MiniBarChart`, `useCallback` untuk 7+ event handlers, `useMemo` untuk derived data.
* Halaman frontend (20 halaman):
  - `/` — Landing page (hero, features, how-it-works)
  - `/login`, `/register` — Auth
  - `/dashboard` — Ringkasan grup, KYC status, widget undian terbaru
  - `/kyc` — Upload KTP + selfie + data bank (dengan preview gambar)
  - `/create-group` — Form pembuatan grup
  - `/join-group` — Gabung via kode undangan
  - `/groups/[id]` — Detail grup, invoice, anggota, hasil undian, pencairan
  - `/groups/[id]/lottery` — **Halaman dedicated undian: eligible members, animasi kocok, provably fair data, verifikasi hash**
  - `/invoices`, `/invoices/[id]` — Riwayat & detail invoice
  - `/lottery-history` — **Riwayat undian semua grup**
  - `/withdrawals` — **Riwayat pencairan dengan filter status**
  - `/admin/kyc` — Admin verifikasi KYC
  - `/admin/withdrawals` — Admin approval pencairan dengan konfirmasi modal

### 2.2 Backend API
* Node.js + Express.js.
* Layer:
  - Presentation: routing dan validation.
  - Business: service untuk KYC, grup, invoice, undian, dan payout.
  - Data: repository akses PostgreSQL.
* **Standardized API response format**:
  - `utils/response.ts` — `success()`, `error()`, `unauthorized()`, `notFound()`, `forbidden()`, `serverError()`, `successList()`.
* **Input validation terpusat** (`utils/validate.ts`):
  - `ValidationError` class dengan `statusCode` dan `code`.
  - Helpers: `required()`, `isEmail()`, `isLength()`, `isPositiveInt()`, `isIn()`, `isStrongPassword()`, `sanitize()`.
* **HTML sanitization** (`utils/sanitize.ts`):
  - `stripHtml()`, `sanitizeString()`, `sanitizeObject()` — cegah XSS pada input string.
* **Pagination konsisten** (`utils/pagination.ts`):
  - `parsePagination(query)`, `buildPaginationMeta(total, page, limit)`, `applyPagination(params, pagination)`.
* **JWT refresh token system** (`utils/jwt.ts`):
  - `generateAccessToken()` — JWT 30 menit.
  - `generateRefreshToken()` — opaque token 40-byte, hash SHA-256 di tabel `refresh_tokens`.
  - `verifyRefreshToken()` — cek hash, expired, revoked.
  - `revokeRefreshToken()` / `revokeAllUserTokens()` — single + all devices logout.
* **Security middleware** (`middleware/`):
  - `security.ts` — helmet config (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy).
  - `rateLimiter.ts` — global (200/15m), login (10/15m), register (5/15m), admin (50/15m).
  - `requestLogger.ts` — log method, path, status, duration, IP, user-agent, user_id ke tabel `request_logs`.
* **Global error handler** di `app.ts` menangkap `ValidationError` dan async errors via `express-async-errors`.
* **CORS**: strict ke `FRONTEND_URL` saja, methods: GET/POST/PATCH/DELETE.
* **Body size limit**: `express.json({ limit: '1mb' })`.
* **Account lockout**: `services/lockoutService.ts` — 5 failed attempts → lock 15 menit (kolom `failed_login_attempts` & `locked_until`).
* Authentication: JWT dengan middleware `authenticate` dan `authorize` untuk RBAC.
* Authorization: role-based access control berdasarkan `role` pengguna (`member`, `super_admin`).

### 2.3 Database
Skema relasional inti (7 tabel):
* `users` — termasuk `bank_name`, `account_holder` untuk pencairan
* `kyc_documents`
* `groups`
* `group_members`
* `invoices`
* `lottery_results` — termasuk `server_seed_hash`, `client_seed`, `server_seed`, `nonce` untuk provably fair
* `withdrawals`

### 2.4 Storage
* Berkas KYC (KTP, selfie, bukti resi) disimpan pada object storage.
* Metadata file tersimpan di database.
* Akses file menggunakan pre-signed URL.

### 2.5 Payment Gateway
* Modul integrasi dengan gateway yang dipilih.
* Fungsi: membuat invoice virtual account, menerima callback pembayaran, melakukan payout.
* Escrow / dompet sementara disimulasikan pada fase awal dengan status invoice dan withdrawal.

## 3. Data Flow
1. Pengguna daftar dan mengunggah data KYC (KTP, selfie, nama bank, nomor rekening, pemilik rekening). Password divalidasi dengan `isStrongPassword()`.
2. Super Admin memverifikasi KYC.
3. Pengguna login → mendapat `accessToken` (JWT 30m) + `refreshToken` (opaque 7d). Jika login gagal 5x, akun lock 15 menit.
4. Frontend menyimpan token di localStorage. Auto-refresh: jika 401, `api.ts` memanggil `/auth/refresh` dengan refreshToken, mendapat token baru, retry request.
5. Ketua membuat grup dan mengundang anggota.
6. Sistem membuat invoice per periode.
7. Anggota membayar melalui payment gateway.
8. Ketua memicu randomizer di halaman dedicated `/groups/[id]/lottery`.
   - Sistem menggunakan algoritma **provably fair**: `SHA-256(server_seed + client_seed + nonce) % eligible_count`.
   - Hanya anggota dengan invoice **PAID** yang eligible.
   - `server_seed_hash` disimpan sebagai commitment sebelum draw; `server_seed` di-reveal setelah draw.
9. Pemenang ditentukan; hasil undian dengan seed data lengkap ditampilkan.
10. Ketua mengajukan pencairan via modal (tanpa `prompt()`).
11. Super Admin menyetujui pencairan via confirmation modal.
12. Sistem memanggil API disbursement payment gateway.

## 4. Integrasi Eksternal
### 4.1 Payment Gateway
* Endpoints:
  - `POST /payments/invoices`
  - `GET /payments/status`
  - `POST /payments/webhook`
  - `POST /payouts`
* Keamanan webhook: signature validation.

### 4.2 Object Storage
* Upload file ke bucket.
* Simpan path dan metadata di DB.
* Hanya pengguna terotorisasi dapat mengakses pre-signed URL.

### 4.3 Notification
* Email / push notification untuk:
  - Verifikasi KYC.
  - Tagihan baru.
  - Pengundian selesai.
  - Pencairan disetujui/ditolak.

## 5. Deployment Architecture
* Environment:
  - Development
  - Staging
  - Production
* Infrastruktur ideal:
  - Frontend di Vercel/Netlify atau containerized di AWS/GCP.
  - Backend di AWS ECS/EKS / GCP Cloud Run / App Engine.
  - PostgreSQL terkelola (RDS / Cloud SQL).
  - Storage di S3 / GCS.
  - CDN dan WAF optional.

## 6. Scalability & Reliability
* Pisahkan frontend dan backend.
* Gunakan connection pooling PostgreSQL.
* Cache read-heavy data jika perlu.
* Gunakan load balancer dan horizontal scaling untuk backend.
* Terapkan health checks dan auto-restart.

## 7. Keamanan Arsitektur
* Boundary:
  - Frontend: public web UI.
  - Backend API: internal domain logic dan integrasi eksternal.
  - Database dan storage: only accessible from backend.
* Semua data sensitif dienkripsi in-transit.
* Role-based authorization di semua endpoint kritis.
* Webhook dan payment callback diverifikasi.

## 8. Modul & Layer
### 8.1 Modul Backend
* Auth
* User/KYC
* Group Management
* Invoice & Billing
* Lottery / Randomizer
* Withdrawal / Disbursement
* Notification

### 8.2 Modul Frontend
* Auth + Profile
* Dashboard
* Group creation / management
* Invoice calendar
* Payment status
* Lottery result
* Withdrawal request
