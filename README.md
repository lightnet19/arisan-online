# Arisan Digital

Arisan Digital adalah aplikasi untuk mengelola arisan uang dan arisan barang secara digital, aman, dan transparan.

## API Response Format
Semua response API menggunakan format standar:
- **Success**: `{ "success": true, "data": { ... } }`
- **Error**: `{ "success": false, "error": "message", "code": "ERROR_CODE" }`
- **Pagination**: `{ "success": true, "data": [...], "pagination": { "total", "page", "limit", "totalPages" } }`

Frontend menggunakan shared API helper (`utils/api.ts`) yang otomatis unwrap response, inject JWT token, dan auto-refresh token pada 401.

## Keamanan
- **Security headers**: helmet (CSP, HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy).
- **CORS**: strict hanya ke `FRONTEND_URL`.
- **Rate limiting**: global (200/15m), login (10/15m), register (5/15m), admin (50/15m).
- **Password policy**: minimal 8 karakter, wajib uppercase, lowercase, digit, special character.
- **Account lockout**: 5 failed login → akun terkunci 15 menit.
- **JWT access token**: expiry 30 menit.
- **Refresh token**: opaque 7 hari, hash SHA-256 di DB, revokable, rotation tiap refresh.
- **Input validation**: terpusat di `utils/validate.ts` dengan error codes spesifik.
- **HTML sanitization**: semua input string di-strip HTML tags (cegah XSS).
- **Body size limit**: 1MB.
- **File upload**: validasi MIME type (image/jpeg, image/png, application/pdf).
- **Request logging**: method, path, status, duration, IP, user-agent, user_id → tabel `request_logs`.

## Struktur Proyek
- `frontend/`: Next.js + TailwindCSS
- `backend/`: Node.js + Express API
- `database/`: skema SQL awal
- `docs/`: rencana dan dokumentasi perencanaan (PRD, ARCHITECTURE, DESIGN, dll.)

## Dokumen Perencanaan
- `AGENTS.md`
- `PRD.md`
- `ARCHITECTURE.md`
- `DESIGN.md`
- `SECURITY.md`
- `TESTING.md`
- `DEPLOYMENT.md`
- `TASK_INSTRUCTIONS.md`
- `ROADMAP.md`
- `ARISAN_APP_BLUEPRINT.md`

## Skrip Utama
### Install dependencies
```bash
npm install
```

### Konfigurasi environment
* Salin `backend/.env.example` ke `backend/.env` dan lengkapi nilai.
* Salin `frontend/.env.example` ke `frontend/.env` jika perlu.

### Frontend
```bash
npm run dev:frontend
```

### Backend
```bash
npm run dev:backend
```

### Payment gateway environment
Set `PAYMENT_PROVIDER` to `xendit`, `midtrans`, or `tripay`, and configure provider-specific keys in `backend/.env`.

Also set the app URLs used by payment integrations:
- `BACKEND_URL=http://localhost:4000`
- `FRONTEND_URL=http://localhost:3000`

For payout/disbursement support, add provider payout config as needed:
- `XENDIT_PAYOUT_BANK_CODE`
- `XENDIT_PAYOUT_ACCOUNT_HOLDER`
- `MIDTRANS_PAYOUT_BANK`
- `MIDTRANS_PAYOUT_ACCOUNT_NAME`
- `TRIPAY_PAYOUT_METHOD`

### Payment API endpoints
* `POST /api/payments/invoices` — create invoice and return payment link
* `GET /api/payments/groups/:groupId/invoices` — list invoices for a group, supports optional `status` query filter
* `GET /api/payments/invoices` — list invoices for current user, supports optional `status` query filter
* `GET /api/payments/invoices/:invoiceId` — fetch a single invoice
* `POST /api/payments/webhook` — provider webhook callback
* `POST /api/payments/invoices/:invoiceId/refresh` — refresh invoice status from payment provider

### Auth API endpoints
* `POST /api/auth/register` — register user (password: 8+ chars, uppercase, lowercase, digit, special char required)
* `POST /api/auth/login` — login, returns `{ accessToken, refreshToken, user }`
* `POST /api/auth/refresh` — refresh expired access token (body: `{ refreshToken }`)
* `POST /api/auth/change-password` — change password (auth required, body: `{ currentPassword, newPassword }`)
* `POST /api/auth/logout` — logout single device (body: `{ refreshToken }`)
* `POST /api/auth/logout-all` — logout all devices (auth required)
* All endpoints require `Authorization: Bearer <accessToken>` header (except register/login/refresh)
* Access token expires in 30 minutes; auto-refresh via 401 interceptor in frontend `utils/api.ts`

### Lottery API endpoints
* `POST /api/groups/:id/draw` — draw lottery winner (leader only, accepts optional `clientSeed` for provably fair)
* `GET /api/groups/:id/lottery-results` — list group lottery results
* `GET /api/groups/:id/eligible-members/:periodNumber` — list members who have paid for the period
* `GET /api/groups/my/lottery-results` — list all lottery results for current user across groups

### Withdrawal API endpoints
* `POST /api/groups/:id/withdrawals` — request withdrawal for a lottery result (group leader only)
* `GET /api/groups/:id/withdrawals` — list group withdrawal requests
* `GET /api/admin/withdrawals?status=pending` — list admin withdrawals by status (super admin only)
* `PATCH /api/admin/withdrawals/:id/approve` — approve a pending withdrawal (super admin only)
* `PATCH /api/admin/withdrawals/:id/reject` — reject a pending withdrawal (super admin only)

### Admin API endpoints
* `GET /api/admin/stats` — platform statistics dashboard (super admin only)
* `GET /api/admin/kyc/pending` — list pending KYC submissions (super admin only)
* `PATCH /api/admin/kyc/:userId/approve` — approve a user's KYC (super admin only)
* `PATCH /api/admin/kyc/:userId/reject` — reject a user's KYC (super admin only)
* `GET /api/admin/users` — list all users with search/filter/pagination (super admin only)
* `GET /api/admin/users/:id` — user detail with KYC docs, groups, invoices (super admin only)
* `GET /api/admin/audit-logs` — paginated audit logs with filters (super admin only)
* `GET /api/admin/request-logs` — paginated request logs with filters (super admin only)

### Halaman Frontend yang tersedia
* `/` — Beranda (hero, features, how-it-works)
* `/login` — Masuk
* `/register` — Pendaftaran (dengan password strength indicator)
* `/dashboard` — Dashboard (KYC status, grup, widget undian terbaru)
* `/create-group` — Buat grup
* `/join-group` — Gabung grup
* `/kyc` — Pengajuan KYC (upload KTP, selfie, data bank)
* `/groups/[id]` — Detail grup (anggota, invoice, undian, pencairan)
* `/groups/[id]/lottery` — **Halaman undian provably fair dengan animasi dan verifikasi SHA-256**
* `/invoices` — Riwayat invoice (dengan filter status)
* `/invoices/[id]` — Detail invoice (denda, refresh, polling status)
* `/lottery-history` — **Riwayat undian semua grup**
* `/withdrawals` — **Riwayat pencairan dengan filter status**
* `/admin` — Admin dashboard (statistik, grafik)
* `/admin/kyc` — Admin verifikasi KYC (super admin)
* `/admin/withdrawals` — Admin approval pencairan (super admin)
* `/admin/users` — Admin daftar pengguna (super admin)
* `/admin/audit-logs` — Admin audit log (super admin)
* 404 — Custom not found page

### Frontend Components
* `Layout.tsx` — Navbar sticky, KYC badge, mobile hamburger menu, skip link (a11y), aria labels
* `SEOHead.tsx` — SEO meta tags (title, description, Open Graph, Twitter Cards) — semua halaman
* `Toast.tsx` — Notifikasi toast (success/error/info/warning), auto-dismiss, stacked
* `Pagination.tsx` — Navigasi halaman (prev/next, page numbers, ellipsis, per-page selector)
* `ErrorBoundary.tsx` — Error boundary dengan fallback UI + retry
* `EmptyState.tsx` / `ErrorState.tsx` — Reusable empty & error state components
* `FormField.tsx` — Form field wrapper dengan inline error
* `PasswordStrength.tsx` — Real-time password strength indicator (5 level)
* `ConfirmModal.tsx` — Modal konfirmasi aksi
* `Skeleton.tsx` — Loading skeletons (CardSkeleton, ListSkeleton, DetailSkeleton)
* `LotteryVerification.tsx` — Client-side SHA-256 verification (dynamically imported)

### Build
```bash
npm run build
```

### Jalankan semua layanan
```bash
npm run dev
```

## Catatan
Proyek ini dikembangkan sebagai mono-repo dengan workspace terpisah untuk frontend dan backend.
