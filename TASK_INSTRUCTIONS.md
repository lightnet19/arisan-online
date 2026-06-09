# TASK_INSTRUCTIONS - Instruksi Tugas Pengembangan

## 1. Tujuan Dokumen
Dokumen ini menyediakan daftar tugas terstruktur dan pola pelaksanaan untuk memastikan setiap fase pengembangan Aplikasi Arisan Digital berjalan sistematis.

## 2. Prinsip Pembagian Tugas
* Definisikan tugas kecil, terukur, dan memiliki output jelas.
* Kelompokkan tugas berdasarkan fitur utama dan fase proyek.
* Tandai dependensi dan prioritas.
* Sertakan acceptance criteria untuk setiap tugas penting.

## 3. Fase Proyek
### 3.1 Fase 1 - Inisialisasi
* Setup repository, struktur proyek, dan environment.
* Buat dokumen perencanaan utama.
* Inisialisasi frontend dan backend skeleton.

### 3.2 Fase 2 - Backend Core
* Auth & user management.
* KYC upload dan approval workflow.
* Manajemen grup, anggota, dan permission.
* Penyusunan database schema.

### 3.3 Fase 3 - Integrasi Pembayaran
* Integrasi payment gateway dengan invoice.
* Callback / webhook payment status.
* Perhitungan biaya platform dan denda.

### 3.4 Fase 4 - Frontend dan UX
* Halaman dashboard, grup, invoice, dan undian.
* Form KYC dan status verifikasi.
* Notifikasi dan pengalaman pengguna.

### 3.5 Fase 5 - Pencairan dan Admin
* Permintaan pencairan dan approval Super Admin.
* Riwayat withdrawal.
* Monitoring dan audit.

### 3.6 Fase 6 - Quality & Consistency ✅
* Standardisasi API response format (`utils/response.ts`).
* Global error handler + `express-async-errors`.
* Input validation terpusat (`utils/validate.ts`).
* Pagination helpers (`utils/pagination.ts`).
* Refactoring semua route ke response helpers.
* Frontend alignment — shared API helper, update response handling.
* Update dokumentasi perencanaan.

### 3.7 Fase 7 - Security & Hardening ✅
* Password strength enforcement (`isStrongPassword()`).
* Account lockout (5 failed → 15m lock, `lockoutService.ts`).
* Password change endpoint.
* Rate limiting (global, login, register, admin via `express-rate-limit`).
* Security headers (helmet — CSP, HSTS, X-Frame-Options, dll).
* CORS hardening (strict ke FRONTEND_URL).
* Body size limit (1MB).
* File upload MIME validation.
* JWT refresh token system (access 30m + refresh 7d, revokable, rotation).
* Frontend auto-refresh interceptor.
* HTML sanitization (`utils/sanitize.ts`).
* Request logging middleware.
* Audit event expansion (login_failed, password_change, dll).
* Database: refresh_tokens table, request_logs table, lockout columns.

### 3.8 Fase 8 - Mobile & Scale-up (Planned)
* JWT refresh token.
* CSP headers.

### 3.8 Fase 8 - Frontend Polish & UX Enhancement ✅
* SEO meta tags & SEOHead component (20 pages).
* Toast notification system (replace all `alert()`).
* Pagination UI component.
* Error boundary & global error UI.
* Empty/Error state reusable components.
* Accessibility (skip link, focus styles, ARIA labels).
* Form validation UX (FormField, PasswordStrength).
* Performance optimization (code splitting, memo, useCallback).

### 3.9 Fase 9 - Mobile & Scale-up (Planned)
* React Native mobile app.
* Payment gateway expansion.
* Advanced analytics.

## 4. Contoh Backlog Prioritas
### High Priority
* Authentication + KYC workflow.
* Group creation + member management.
* Invoice generation dan payment record.
* Randomizer undian dasar.
* Withdrawal request dan approval.

### Medium Priority
* UI/UX polish dan responsive layout.
* Notifikasi email / alert.
* Audit log dan analytics dashboard.
* Komisi ketua dan denda keterlambatan.

### Low Priority
* Animasi pengundian.
* Integrasi beberapa payment gateway.
* Mobile-specific optimizations.
* Full graph analytics.

### Completed — P3 Frontend Polish & UX Enhancement
* SEO meta tags (`SEOHead` component) — all 20 pages with unique title, description, OG tags.
* Toast notification system (`Toast` context + provider + hook) — replace all `alert()` calls.
* Pagination UI component (prev/next, page numbers, ellipsis, per-page selector).
* Error boundary (`ErrorBoundary`) — page-level + section-level.
* Empty state + error state reusable components (`EmptyState`, `ErrorState`).
* Accessibility (skip link, `:focus-visible`, ARIA labels, semantic HTML).
* Form validation UX (`FormField`, `PasswordStrength` indicator).
* Performance (dynamic import for `LotteryVerification`, `React.memo`, `useMemo`, `useCallback`).
* robots.txt + sitemap.xml.

### Completed — P2 Security Hardening
* Password strength (`isStrongPassword()`), account lockout, password change.
* Rate limiting (helmet + express-rate-limit).
* JWT refresh token system (access 30m, refresh 7d revokable, rotation).
* Security headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options).
* CORS hardening, body size limit, file upload MIME validation.
* HTML sanitization (`utils/sanitize.ts`).
* Request logging middleware.
* Audit event expansion (login_failed, password_change, refresh_token, logout).
* Frontend auto-refresh interceptor (`utils/api.ts`).
* Database: `refresh_tokens`, `request_logs`, lockout columns.

### Completed — P1 Quality & Consistency
* Standardized API response format (`backend/src/utils/response.ts`).
* Input validation without external dependencies (`backend/src/utils/validate.ts`).
* Pagination helpers (`backend/src/utils/pagination.ts`).
* Global error handler (`backend/src/app.ts` + `express-async-errors`).
* All routes refactored: auth.ts ✅, kyc.ts ✅, groups.ts ✅, payments.ts ✅, admin.ts ✅.
* Frontend API helper (`frontend/utils/api.ts`) — auto auth + response unwrapping.
* All 15+ frontend pages updated to new response format.

## 5. Task Format
Setiap tugas sebaiknya memiliki:
1. Judul singkat.
2. Deskripsi lengkap.
3. Acceptance criteria.
4. Estimasi effort.
5. Dependensi.
6. Owner.

## 6. Contoh Tugas
### Tugas: Implementasi Registrasi dan KYC
* Deskripsi: Buat flow pendaftaran pengguna dengan upload KTP dan selfie.
* Acceptance criteria:
  - Pengguna dapat mendaftar dengan email dan password.
  - Pengguna dapat mengunggah dokumen KYC.
  - Status KYC tersimpan dan bisa dilihat oleh Super Admin.

### Tugas: Pembuatan Grup Arisan
* Deskripsi: Buat API dan UI untuk membuat grup tipe uang/barang.
* Acceptance criteria:
  - Ketua dapat menentukan nominal dan siklus.
  - Kode undangan dibuat otomatis.
  - Grup muncul di dashboard Ketua.

### Tugas: Integrasi Payment Gateway
* Deskripsi: Siapkan modul untuk membuat invoice dan menangani callback.
* Acceptance criteria:
  - Invoice tercatat di database.
  - Payment status ter-update setelah callback.
  - Total biaya sesuai dengan rule biaya platform.

## 7. Implementasi Sprint
* Sprint 1: Setup & auth ✅
* Sprint 2: Grup dan anggota ✅
* Sprint 3: Pembayaran dan invoice ✅
* Sprint 4: Randomizer dan withdrawal ✅

### Referensi Implementasi Fase 5 - Randomizer & Withdrawal
#### Tugas: Provably Fair Lottery Draw
* **Deskripsi**: Implementasi algoritma undian provably fair berbasis SHA-256 dengan server seed commitment + client seed + nonce.
* **File**: `backend/src/services/lotteryService.ts`
* **Acceptance**:
  - Hanya anggota dengan invoice PAID yang eligible.
  - `server_seed_hash` tersimpan sebagai commitment sebelum draw.
  - `server_seed` di-reveal setelah draw.
  - Verifikasi hash bisa dilakukan client-side via Web Crypto API.

#### Tugas: Dedicated Lottery Page
* **File baru**: `frontend/pages/groups/[id]/lottery.tsx`
* **Acceptance**:
  - Input periode, client seed opsional, deskripsi hadiah.
  - Eligible members list dengan animasi highlight saat draw.
  - Hasil undian menampilkan seed data lengkap.
  - Verifikasi mandiri via form input seed.

#### Tugas: Withdrawal Modal (Replace prompt())
* **File**: `frontend/pages/groups/[id].tsx`
* **Acceptance**:
  - Modal form dengan field amount (default total paid).
  - Validasi amount > 0.
  - Submit via POST `/api/groups/:id/withdrawals`.

#### Tugas: Admin Approval Confirmation Modal
* **File**: `frontend/pages/admin/withdrawals.tsx`
* **Acceptance**:
  - Approve/reject via confirmation dialog.
  - Tampilkan hasil disbursement setelah approve.

### Referensi Implementasi P1 - Quality & Consistency
#### Tugas: Standardized API Response Format
* **Deskripsi**: Semua response API menggunakan format `{ success: true, data: ... }` / `{ success: false, error, code }`.
* **File**: `backend/src/utils/response.ts`
* **Acceptance**:
  - Helper functions: `success()`, `error()`, `unauthorized()`, `forbidden()`, `notFound()`, `serverError()`, `successList()`.
  - Error response menyertakan `code` untuk identifikasi tipe error.

#### Tugas: Global Error Handler
* **Deskripsi**: Middleware error handler yang menangkap ValidationError dan async errors.
* **File**: `backend/src/app.ts`, `backend/src/utils/validate.ts`
* **Acceptance**:
  - `express-async-errors` di-import di entry point.
  - 4-argument error middleware mengembalikan `{ success: false, error, code }`.
  - `process.on('unhandledRejection')` mencegah crash.

#### Tugas: Input Validation
* **Deskripsi**: Validasi input tanpa dependensi eksternal.
* **File**: `backend/src/utils/validate.ts`
* **Acceptance**:
  - `required()` — throw ValidationError jika field kosong.
  - `isEmail()`, `isLength()`, `isPositiveInt()`, `isPositiveNumber()`, `isIn()`.
  - Error codes: `REQUIRED`, `INVALID_EMAIL`, `INVALID_ID`, `INVALID_VALUE`, `INVALID_STATUS`.

#### Tugas: Pagination Helpers
* **Deskripsi**: Pagination konsisten di semua list endpoints.
* **File**: `backend/src/utils/pagination.ts`
* **Acceptance**:
  - `parsePagination(query)` — default page=1, limit=20, max=100.
  - `buildPaginationMeta(total, page, limit)` — `{ total, page, limit, totalPages }`.
  - `applyPagination(params, pagination)` — generate SQL LIMIT/OFFSET.

#### Tugas: Refactor All Routes
* **Files**: `auth.ts`, `kyc.ts`, `groups.ts`, `payments.ts`, `admin.ts`
* **Acceptance**:
  - Semua response menggunakan response helpers.
  - Input validation menggunakan validate helpers.
  - Error codes spesifik untuk tiap endpoint.
  - Audit log untuk event penting.

#### Tugas: Frontend API Helper
* **Deskripsi**: Shared utility untuk API calls dengan auto auth + response unwrapping.
* **File**: `frontend/utils/api.ts`
* **Acceptance**:
  - `apiGet`, `apiPost`, `apiPatch`, `apiUpload` — semua return typed data.
  - Unwrap `{ success: true, data }` secara otomatis.
  - Throw error dengan message dari `{ success: false, error }`.
  - Inject JWT token dari localStorage.

#### Tugas: Update All Frontend Pages
* **15+ pages**: login, register, dashboard, groups, invoices, admin, dll.
* **Acceptance**:
  - Semua fetch calls menggunakan API helper.
  - Error handling via try/catch.
  - Tidak ada `data.error` atau `if (response.ok)` patterns lama.
  - Build Next.js compiled successfully (0 errors).
  - Semua 63 backend tests passing.

## 8. Review dan Penyesuaian
* Tinjau backlog setiap minggu.
* Sesuaikan prioritas berdasarkan feedback dan risiko.
* Update dokumentasi jika scope berubah.
