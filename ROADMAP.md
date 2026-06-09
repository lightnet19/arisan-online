# ROADMAP - Roadmap Pengembangan Aplikasi Arisan Digital

## 1. Visi Jangka Panjang
Membangun platform arisan digital yang terintegrasi, aman, dan mudah digunakan oleh Super Admin, Ketua Arisan, dan Anggota, lalu berkembang ke mobile app.

## 2. Fase Pengembangan
### Fase 1: Perencanaan dan Inisialisasi
* Dokumentasi perencanaan: PRD, ARCHITECTURE, DESIGN, SECURITY, TESTING, DEPLOYMENT.
* Setup repository dan struktur aplikasi dasar.
* Inisialisasi frontend Next.js dan backend Node.js.

### Fase 2: Backend Core
* Implementasi auth dan user management.
* KYC upload dan approval workflow.
* Database schema dan manajemen grup.
* API untuk anggota dan grup.

### Fase 3: Integrasi Payment Gateway
* Invoice creation engine.
* Payment callback webhook.
* Biaya platform dan komisi ketua.
* Denda keterlambatan.

### Fase 4: Frontend Web
* Dashboard dan halaman user.
* Form pendaftaran, KYC, dan profil.
* Tampilan grup, invoice, dan hasil undian.
* Experience pembayaran dan notifikasi.

### Fase 5: Randomizer & Withdrawal ✅
* Algoritma pengundian **provably fair** (SHA-256, server seed commitment, client seed, nonce).
* Halaman dedicated `/groups/[id]/lottery` dengan animasi kocok dan data seed lengkap.
* **Verifikasi mandiri client-side** via Web Crypto API.
* **Eligibility**: hanya anggota dengan invoice PAID yang ikut undian.
* Permintaan pencairan via **modal form** (tanpa `prompt()`).
* Approval / rejection via **confirmation modal**.
* Integrasi payout gateway (adapter).
* Riwayat pencairan di `/withdrawals`.

### Fase 6: Quality & Consistency ✅
* **P1 A1**: Standardized API response format — `utils/response.ts` (success, error, unauthorized, notFound, forbidden, serverError, successList).
* **P1 A2**: Global error handler — `express-async-errors`, 4-argument error middleware di `app.ts`, `unhandledRejection` handler.
* **P1 A3**: Input validation — `utils/validate.ts` (ValidationError, required, isEmail, isLength, isPositiveInt, isIn, sanitize).
* **P1 A4**: Pagination helpers — `utils/pagination.ts` (parsePagination, buildPaginationMeta, applyPagination).
* **P1 B1-B6**: Route refactoring — semua route (auth, kyc, groups, payments, admin) menggunakan response helpers + validation.
* **P1 C1-C2**: Frontend alignment — shared API helper `utils/api.ts`, update 15+ halaman ke format response baru.
* **P1 D1**: Testing — 63 backend tests passing, frontend build compiled successfully.

### Fase 7: Security & Hardening ✅
* **Password policy**: `isStrongPassword()` — 8+ chars, uppercase, lowercase, digit, special character.
* **Account lockout**: 5 failed attempts → lock 15 menit (DB-persisted, kolom `failed_login_attempts` & `locked_until`).
* **Password change**: `POST /api/auth/change-password` — verify current, validate new, audit log.
* **Rate limiting**: global (200/15m), login (10/15m), register (5/15m), admin (50/15m) via `express-rate-limit`.
* **Security headers**: helmet — CSP, HSTS 1 year, X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy.
* **CORS hardening**: strict ke `FRONTEND_URL` saja, methods terbatas.
* **Body size limit**: 1MB (cegah DoS).
* **File upload MIME validation**: validasi `file.mimetype` (bukan cuma ekstensi).
* **JWT refresh token system**: access token 30m + refresh token 7d (opaque, hash SHA-256 di DB, revokable, rotation).
* **Logout**: single device (`POST /api/auth/logout`) + all devices (`POST /api/auth/logout-all`).
* **Frontend auto-refresh**: 401 interceptor di `api.ts` → auto-refresh token → retry request.
* **HTML sanitization**: `utils/sanitize.ts` — `stripHtml`, `sanitizeString`, `sanitizeObject`.
* **Request logging middleware**: method, path, status, duration, IP, user-agent, user_id → tabel `request_logs`.
* **Audit events expansion**: `login_failed`, `password_change`, `refresh_token`, `logout`, `logout_all`.
* **Database**: tabel `refresh_tokens`, tabel `request_logs`, kolom lockout di `users`.

### Fase 8: Frontend Polish & UX Enhancement ✅
* **SEO & Meta Tags**: `SEOHead` component di semua 20 halaman — title, description, Open Graph, Twitter Cards. `robots.txt` + `sitemap.xml`.
* **Toast Notification**: `Toast` component dengan context/provider — ganti semua `alert()` calls.
* **Pagination UI**: `Pagination` reusable component — prev/next, page numbers, ellipsis, per-page selector.
* **Error Boundary**: `ErrorBoundary` component — page-level + section-level, fallback UI dengan retry.
* **Empty/Error States**: `EmptyState` + `ErrorState` reusable components — icon, message, CTA.
* **Accessibility**: Skip link, `:focus-visible` styles, ARIA labels (`aria-expanded`, `aria-label`), semantic HTML.
* **Form Validation UX**: `FormField` wrapper with inline errors, `PasswordStrength` indicator (5-level real-time).
* **Performance**: Code splitting (`LotteryVerification` dynamic import), React.memo, useMemo, useCallback pada 7+ handlers.
* **20 pages, 0 TypeScript errors** — First Load JS: 86-91 kB per page.

### Fase 9: Mobile & Scale-up (Planned)
* Rilis mobile app berbasis React Native.
* Perluas payment gateway dan integrasi lokal.
* Tambahkan analytics lanjutan dan fitur komunitas.

## 3. Milestones
1. MVP Core: Auth, KYC, group management, invoice, undian, withdrawal.
2. Integrasi pembayaran dan admin approval.
3. UI/UX lengkap untuk ketiga role.
4. Staging deployment dan user acceptance test.
5. Production launch.

## 4. Timeline Cadangan
* Bulan 1-2: Perencanaan dan Pembangunan Backend.
* Bulan 3: Integrasi Pembayaran dan Database Stabil.
* Bulan 4: Frontend, UX, dan Testing.
* Bulan 5: Deployment dan Iterasi pertama.
* Bulan 6: Mobile proof-of-concept.

## 5. Risiko dan Mitigasi
* Risiko KYC lambat: gunakan proses manual sementara dengan dashboard verifikasi.
* Risiko pembayaran gagal: gunakan sandbox gateway dan validasi signature.
* Risiko keamanan: utamakan HTTPS, RBAC, dan audit log.
* Risiko scope creep: fokus pada MVP value terlebih dahulu.

## 6. Sukses Kunci
* MVP dapat memproses setidaknya 1 grup aktif dengan payment flow lengkap.
* Pencairan dana dapat disetujui dan dilacak.
* Pengguna merasa aman dan nyaman lewat dashboard.
* Sistem siap dikembangkan menuju mobile.
