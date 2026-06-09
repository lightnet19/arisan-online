# Devlog

## 2026-06-09

### Notifikasi Email — Nodemailer untuk KYC, Invoice, Undian, Withdrawal

#### Email Templates (7 templates)
- **`backend/src/services/emailTemplates.ts`**: 7 template functions HTML inline-style.
  - `kycApproved()` / `kycRejected()` — Status verifikasi KYC.
  - `invoiceCreated()` / `invoicePaid()` — Invoice dengan tombol bayar, konfirmasi lunas.
  - `lotteryResult()` — Ucapan berbeda untuk pemenang vs anggota lain.
  - `withdrawalRequest()` — Notifikasi untuk Super Admin.
  - `withdrawalStatus()` — Approved/rejected dengan warna hijau/merah.
- Base wrapper: header "Arisan Digital", footer copyright.

#### Notification Service
- **`backend/src/services/notificationService.ts`**: Nodemailer SMTP sender + 8 helper functions.
  - `sendEmail()` — Kirim email via SMTP, fallback mock mode (console.log).
  - `notifyKycApproved()` / `notifyKycRejected()` — Kirim ke user.
  - `notifyInvoiceCreated()` / `notifyInvoicePaid()` — Query invoice + user dari DB.
  - `notifyLotteryResult()` — Kirim ke SEMUA anggota grup (pemenang beda template).
  - `notifyWithdrawalRequest()` — Kirim ke semua Super Admin.
  - `notifyWithdrawalStatus()` — Kirim ke pemenang.
- **Mock mode**: Jika `SMTP_HOST` tidak diset, log ke console (cocok untuk development).
- **Fire-and-forget**: Semua notifikasi tidak di-await (tidak memperlambat response API).

#### Integration ke Routes
- `admin.ts` — KYC approve/reject, withdrawal approve/reject.
- `payments.ts` — Invoice created, invoice paid (webhook).
- `groups.ts` — Lottery draw, withdrawal request.

#### Environment
- `.env.example`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`.

### Sandbox Payment — DuitKu Provider, Simulation & Tests

#### DuitKu Provider
- **`backend/src/services/paymentProviders/duitku.ts`**: Full provider implementation.
  - `createPaymentInvoice()` — POST ke sandbox DuitKu dengan MD5 signature (merchantCode + apiKey + amount + merchantOrderId).
  - `verifyWebhookPayload()` — Validasi signature callback DuitKu.
  - `fetchInvoiceStatus()` — Cek status transaksi.
  - `disburseFunds()` — Mock (DuitKu tidak punya disbursement API).
- **Registered in `paymentGateway.ts`** dengan `case 'duitku'`.
- **`.env.example`**: `DUITKU_MERCHANT_CODE`, `DUITKU_API_KEY`.

#### Simulation Script
- **`backend/scripts/simulate-payment.ts`**: CLI tool untuk simulasi webhook.
  - `npx ts-node scripts/simulate-payment.ts --invoice-id=1 --provider=xendit --status=paid`
  - Support: xendit, midtrans, tripay, duitku.
  - Payload realistis per provider.

#### Automated Tests (3 new suites)
- **`signatures.test.ts`** (13 tests): Signature validation untuk semua provider — valid rejected, invalid accepted, status mapping.
- **`providers.test.ts`** (20 tests): Contract tests — response shape validation untuk createPaymentInvoice, verifyWebhookPayload, fetchInvoiceStatus, disburseFunds (x 4 provider).
- **`paymentFlow.test.ts`** (11 tests): Full E2E flow with mocked DB — invoice creation, listing, refresh, webhook callback, late penalty, batch invoice, authorization.

#### Documentation
- **`docs/PAYMENT_SETUP.md`**: Complete payment setup guide — account registration, ngrok tunnel, env config, webhook URLs, curl examples, payload examples, verification checklist.

#### Final Stats
- **20 frontend pages**, 0 errors.
- **63 backend tests**, 6 suites, all passing.

#### Docker Setup
- **`Dockerfile.frontend`**: Multi-stage build (node:20-alpine). Stage 1: build Next.js. Stage 2: production with `npm start`.
- **`Dockerfile.backend`**: Multi-stage build (node:20-alpine with python3/g++ for bcrypt). Stage 1: compile TypeScript. Stage 2: production with compiled JS.
- **`docker-compose.yml`**: 3 services — `postgres` (16-alpine, auto-init schema), `backend` (port 4000, health check dependency), `frontend` (port 3000). Named volumes for DB data and uploads.

#### CI/CD Pipeline (GitHub Actions)
- **`ci.yml`**: Triggers on push/PR to main/staging.
  - Job 1: Backend lint & test (with PostgreSQL service container) + build.
  - Job 2: Frontend lint + build.
  - Job 3: Docker image build verification.
- **`deploy.yml`**: Two triggers.
  - Push to `staging`: Deploy backend to Railway, frontend to Vercel preview.
  - GitHub Release: Build Docker images, push to GHCR, deploy to Cloud Run.

#### Infrastructure Updates
- **`DEPLOYMENT.md`**: Complete rewrite with Docker commands, service table, CI/CD workflow details, deployment checklist.
- **`package.json` (root)**: Added scripts: `test`, `test:coverage`, `docker:up`, `docker:down`, `docker:build`.
- **Frontend build**: 17 static pages, compiled successfully, 0 TypeScript errors.
- **Backend tests**: 63 tests passing (6 suites).

### Fase 6B — Testing Infrastructure

#### Backend Unit & Integration Tests
- Installed **Jest**, **ts-jest**, **supertest** for backend testing.
- Created **6 test suites** with **63 tests** — all passing:
  - `invoiceService.test.ts` (9 tests): Platform fee calculation, late penalty calculation.
  - `lotteryService.test.ts` (5 tests): Provably fair `verifyDrawResult()`, deterministic seed, nonce-based winner selection.
  - `api/auth.test.ts` (8 tests): Health endpoint, validation errors, auth protected routes.
  - `providers.test.ts` (20 tests): Contract tests for Xendit, Midtrans, Tripay, Duitku.
  - `signatures.test.ts` (13 tests): Webhook signature validation for all providers.
  - `paymentFlow.test.ts` (11 tests): Full E2E flow with mocked DB.
- Test scripts added: `npm test` (run) and `npm run test:coverage` (with coverage).
- **Jest config** at `backend/jest.config.js`.

#### Frontend E2E Tests
- Installed **Cypress** for end-to-end testing.
- **Cypress config** at `frontend/cypress.config.ts`.
- **10 E2E tests** in `cypress/e2e/app.cy.ts`:
  - Landing page rendering (hero, features, how-it-works).
  - Navigation to login/register pages.
  - Form field validation (email, password fields visible).
  - Dashboard access without auth.
- Test scripts: `npm run test:e2e` (headless) and `npm run test:e2e:open` (interactive).
- Frontend build: **17 static pages, 0 errors**.

### Fase 6A — Feature Completion (Hardening)

#### Late Penalty (6A.1)
- `refreshInvoiceStatus()` dan `paymentWebhookService` sekarang memanggil `calculateLatePenalty()` saat invoice terbayar setelah due date.
- Denda: 1% per hari keterlambatan dari base amount.
- Frontend: invoice detail page menampilkan card denda merah bila `late_penalty > 0`.

#### Leader Fee / Komisi Ketua (6A.2)
- `createWithdrawalRequest()` sekarang membaca `leader_fee_rules` (JSONB) dari tabel `groups`.
- Mendukung tipe `percentage` dan `fixed` fee.
- Mengembalikan `grossAmount`, `leaderFee`, `leaderFeeDetail`, `netAmount` ke response.

#### Batch Invoice Creation (6A.3)
- Route baru: `POST /api/payments/groups/:groupId/batch-invoices` (leader only).
- Memanggil `createInvoicesForGroup()` yang sudah ada — membuat invoice untuk SEMUA anggota.
- Frontend: tombol "Invoice Semua" di group detail (leader only).

#### File Upload untuk KYC (6A.4)
- Backend: endpoint `POST /api/kyc/upload` via `multer`, simpan ke `backend/uploads/`.
- File statis diserve via `/uploads` di Express.
- Frontend: ganti input URL teks → drag-and-drop file upload area dengan preview.
- Dukungan format: .jpg, .jpeg, .png, .pdf (max 5MB).

#### Audit Log (6A.5)
- Service baru: `backend/src/services/auditLog.ts`.
- Tabel baru `audit_logs` di schema dengan index pada `user_id`, `action`, `created_at`.
- Mendukung tipe event: auth, kyc, group, invoice, lottery, withdrawal.

#### Due Date Auto-Expire (6A.6)
- `expireOverdueInvoices()` otomatis update `pending` → `expired` untuk invoice yang melewati due date.
- Dipanggil sebelum setiap `listInvoicesForGroup()` dan `listInvoicesByUser()`.

### Fase 5 — Randomizer & Withdrawal (Full Implementation)

#### Backend — Provably Fair & Eligibility
- **Schema migration** (`database/schema.sql`): Added `bank_name`/`account_holder` to `users`; added `server_seed_hash`/`client_seed`/`server_seed`/`nonce` to `lottery_results`.
- **Provably fair lottery** (`backend/src/services/lotteryService.ts`): Replaced `Math.random()` with SHA-256 hash-based draw using server seed commitment + client seed + nonce. Added `verifyDrawResult()`, `getEligibleMembersForPeriod()`, `listLotteryResultsForUser()`.
- **Eligibility**: Only members with **paid** invoices for the period can join the draw (minimum 2).
- **KYC bank fields** (`backend/src/routes/kyc.ts`): POST now accepts `bankName`/`accountHolder`; GET returns full bank info.
- **New API routes**: `GET /api/groups/:id/eligible-members/:periodNumber`, `GET /api/groups/my/lottery-results`.
- **Draw route** (`backend/src/routes/groups.ts`): Now accepts optional `clientSeed` param for provably fair.

#### Frontend — New Pages
- **Dedicated lottery page** (`frontend/pages/groups/[id]/lottery.tsx`): Configure period, client seed, eligible member list with highlight animation, winner announcement card, **full seed data display** (server_seed_hash, client_seed, server_seed, nonce), **client-side SHA-256 verification** via Web Crypto API.
- **Lottery history** (`frontend/pages/lottery-history.tsx`): All lottery results across user's groups.
- **Withdrawal history** (`frontend/pages/withdrawals/index.tsx`): All withdrawal requests with status filter.

#### Frontend — Modal Replacements (removed all `prompt()` calls)
- **Withdrawal modal**: Replaced `prompt()` in group detail with proper modal form.
- **Invoice modal**: Replaced `prompt()` with modal form.
- **Admin confirmation modal**: Replaced direct approve/reject with confirmation dialog.
- **Dashboard**: Added "Riwayat Undian"/"Riwayat Pencairan" links, "Undian Terbaru" widget.
- **Group detail**: Removed all `alert()`/`prompt()` calls — now uses modals and links to dedicated lottery page.

#### Build
- **17 static pages** (up from 14), 0 TypeScript errors, compiled successfully.

### Fase 4 — UI/UX Polish (Frontend)
- Created shared `components/Layout.tsx` with sticky navbar, user info, KYC badge, mobile hamburger menu, and footer.
- Updated `_app.tsx` to wrap all pages with Layout component.
- Fixed `login.tsx` — added missing password input field and link to register page.
- Polished `register.tsx` — added link to login page.
- Revamped landing page `index.tsx` with hero section, feature cards (manajemen grup, pembayaran, transparansi), and 4-step how-it-works flow.
- Improved `dashboard.tsx` — added KYC status badge, loading/error states, empty group state with CTA buttons, cleaner stats cards for admin.
- Enhanced `kyc.tsx` — added KYC status awareness (approved/pending/rejected info boxes), bank name dropdown, account holder field, image preview for KTP/selfie URLs, better form UX.
- Updated all planning documents: `ARCHITECTURE.md`, `PRD.md`, `ROADMAP.md`, `DESIGN.md`, `TESTING.md`, `TASK_INSTRUCTIONS.md`, `SECURITY.md`, `README.md` with Fase 5 information.

## 2026-06-07

### Payment gateway and invoice integration
- Added backend payment provider adapter support for Xendit, Midtrans, and Tripay.
- Added generic payment gateway service in `backend/src/services/paymentGateway.ts`.
- Added invoice creation and payment information attachment in `backend/src/services/invoiceService.ts`.
- Added payment routes in `backend/src/routes/payments.ts`:
  - `POST /api/payments/invoices`
  - `GET /api/payments/groups/:groupId/invoices`
  - `GET /api/payments/invoices`
  - `GET /api/payments/invoices/:invoiceId`
  - `POST /api/payments/webhook`
- Added database schema fields for payment tracking in `database/schema.sql`:
  - `payment_provider`
  - `payment_url`
  - `provider_metadata`
- Added `backend/src/db.ts` for PostgreSQL connection pooling.
- Updated `backend/src/app.ts` to mount payment router and preserve raw webhook body.
- Updated `backend/.env.example` with payment provider configuration.

### Frontend invoice and group experience
- Added group detail invoice integration in `frontend/pages/groups/[id].tsx`.
- Added invoice detail page in `frontend/pages/invoices/[id].tsx`.
- Added invoice history page in `frontend/pages/invoices/index.tsx`.
- Added dashboard navigation to invoice history in `frontend/pages/dashboard.tsx`.
- Added invoice status filter support in `backend/src/services/invoiceService.ts`, `backend/src/routes/payments.ts`, and `frontend/pages/invoices/index.tsx`.
- Added group invoice status filter in `frontend/pages/groups/[id].tsx`.
- Added lottery draw capability in `backend/src/services/lotteryService.ts`, `backend/src/routes/groups.ts`, and `frontend/pages/groups/[id].tsx`.
- Added group lottery API docs to `README.md`.

## 2026-06-09

### P1: Quality & Consistency — API Response Standardization

#### Utility Layer (New Files)
- **`backend/src/utils/response.ts`**: Standardized API response helpers.
  - `success(res, data, status)` → `{ success: true, data }`
  - `error(res, message, status, code)` → `{ success: false, error, code }`
  - `unauthorized(res)`, `forbidden(res)`, `notFound(res)`, `serverError(res, err)`
  - `successList(res, data, total, page, limit)` — paginated list response.
- **`backend/src/utils/validate.ts`**: Input validation without external dependencies.
  - `ValidationError` class with `statusCode` and `code`.
  - Helpers: `required()`, `isEmail()`, `isLength()`, `isPositiveInt()`, `isPositiveNumber()`, `isIn()`, `sanitize()`.
  - Error codes: `REQUIRED`, `INVALID_EMAIL`, `INVALID_ID`, `INVALID_VALUE`, `INVALID_STATUS`, dll.
- **`backend/src/utils/pagination.ts`**: Consistent pagination for list endpoints.
  - `parsePagination(query)` — default page=1, limit=20, max=100.
  - `buildPaginationMeta(total, page, limit)` — `{ total, page, limit, totalPages }`.
  - `applyPagination(params, pagination)` — SQL LIMIT/OFFSET clause generation.

#### Global Error Handling
- **`backend/src/app.ts`**: Added `express-async-errors` import, 4-argument global error handler, `process.on('unhandledRejection')` handler.
- Error handler catches `ValidationError` with proper status code and code, and generic errors with 500.

#### Route Refactoring (B1-B6)
- **`auth.ts`** — Uses `required()`, `isEmail()`, `isLength()` for validation; `success()`, `error()` for responses.
- **`kyc.ts`** — Uses `unauthorized()`, `success()`, `error()`; endpoint `/upload` uses `unauthorized(res)`.
- **`groups.ts`** — Complete rewrite: all response helpers, validation (`isPositiveInt`, `isIn`, `isPositiveNumber`), error codes (`GROUP_FULL`, `ALREADY_MEMBER`, `DUPLICATE_DRAW`, `KYC_NOT_APPROVED`, `NO_BANK_ACCOUNT`, `INVALID_AMOUNT`), audit log for `group.create`.
- **`payments.ts`** — All list endpoints refactored to `success()`/`unauthorized()`/`notFound()`/`forbidden()`; batch-invoices uses `isPositiveInt` for periodNumber.
- **`admin.ts`** — Stats, users, audit-logs use `success()`/`error()`/`notFound()`/`serverError()`; pagination via `parsePagination()`.

#### Frontend Alignment (C1-C2)
- **`frontend/utils/api.ts`** (NEW): Shared API helper.
  - `apiGet<T>(path)` — GET request with auth + response unwrapping.
  - `apiPost<T>(path, body)` — POST request.
  - `apiPatch<T>(path, body)` — PATCH request.
  - `apiUpload<T>(path, formData)` — multipart upload.
  - `getToken()` — get JWT from localStorage.
  - `API_BASE` — base URL from `NEXT_PUBLIC_API_URL`.
  - All helpers unwrap `{ success: true, data: ... }` → return `data`, throw on error.
- **15+ frontend pages updated**: login, register, create-group, join-group, dashboard, kyc, groups/[id], groups/[id]/lottery, invoices/index, invoices/[id], lottery-history, withdrawals/index, admin/index, admin/kyc, admin/withdrawals, admin/users, admin/audit-logs, Layout.
- All raw `fetch()` calls replaced with typed helpers.
- Error handling via try/catch instead of `if (response.ok)` / `data.error` checks.

#### Test & Build Status
- **Backend**: 63 tests passing, 6 suites ✅
- **Frontend**: Next.js build compiled successfully, 0 TypeScript errors ✅
- **Test suites**:
  - `api/auth.test.ts` (8 tests) — Auth API validation.
  - `invoiceService.test.ts` (9 tests) — Platform fee, late penalty.
  - `lotteryService.test.ts` (5 tests) — Provably fair verification.
  - `providers.test.ts` (20 tests) — Contract tests for all 4 payment providers.
  - `signatures.test.ts` (13 tests) — Webhook signature validation.
  - `paymentFlow.test.ts` (11 tests) — Full E2E flow with mocked DB.

## 2026-06-09

### P2: Security Hardening — Complete

#### Phase A: Security Middleware & Headers
- **Dependencies**: `helmet` + `express-rate-limit` installed.
- **`middleware/security.ts`**: helmet configuration with strict CSP (allow 'self', API_BASE, FRONTEND_URL, nonce-based scripts), HSTS (max-age 1 year), X-Frame-Options DENY, X-Content-Type-Options nosniff, Referrer-Policy strict-origin-when-cross-origin, DNS prefetch disabled.
- **`middleware/rateLimiter.ts`**: 4 rate limiters — global (200/15m), login (10/15m), register (5/15m), admin (50/15m). All skip in test mode. Headers `RateLimit-*` included.
- **`app.ts`**: Applied in order — helmet → CORS (strict to FRONTEND_URL) → global limiter → body parser (1MB limit) → request logger → routes. Route-specific limiters on `/api/auth` (loginLimiter) and `/api/admin` (heavyLimiter).
- **CORS hardening**: `app.use(cors({ origin: [FRONTEND_URL], methods: ['GET','POST','PATCH','DELETE'], allowedHeaders: ['Content-Type','Authorization'], credentials: true }))`.
- **File upload MIME validation**: multer `fileFilter` now validates `file.mimetype` (`image/jpeg`, `image/png`, `application/pdf`) in addition to extension check.

#### Phase B: Password Policy & Auth Hardening
- **`utils/validate.ts`**: Added `isStrongPassword()` — validates min 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char. Error code: `WEAK_PASSWORD`.
- **`routes/auth.ts`**: Register now uses `isStrongPassword()` instead of `isLength(6, 128)`. Name sanitized with `sanitize()`.
- **`POST /api/auth/change-password`**: New authenticated endpoint. Body: `{ currentPassword, newPassword }`. Verifies current password, validates new via `isStrongPassword()`, ensures different, hashes + updates DB. Audit log: `auth.password_change`.
- **`services/lockoutService.ts`** (NEW): Account lockout with 3 functions.
  - `recordFailedAttempt(email)` — increment counter, set `locked_until` if >= 5 attempts.
  - `isLocked(email)` — returns remaining lock minutes (0 if not locked).
  - `resetAttempts(email)` — reset counter on successful login.
- **Schema**: `ALTER TABLE users ADD COLUMN failed_login_attempts INTEGER DEFAULT 0`, `ADD COLUMN locked_until TIMESTAMP`.
- **Login flow**: check lockout → compare password → if failed: record attempt + audit log → if success: reset attempts + generate tokens.

#### Phase C: JWT Refresh Token & Session Management
- **`utils/jwt.ts`** (NEW): Complete JWT management.
  - `generateAccessToken(user)` — JWT signed with `JWT_SECRET`, expiry 30 menit.
  - `generateRefreshToken(userId)` — crypto.randomBytes(40).toString('hex'), hash SHA-256 disimpan di DB, expiry 7 hari.
  - `verifyRefreshToken(rawToken)` — cek hash di `refresh_tokens`, validasi revoked_at dan expires_at.
  - `revokeRefreshToken(rawToken)` / `revokeAllUserTokens(userId)` — soft delete via `revoked_at`.
  - `hashToken(token)` — SHA-256 hex digest.
- **Schema**: `CREATE TABLE refresh_tokens (id, user_id FK, token_hash VARCHAR(64), expires_at, created_at, revoked_at)` dengan index pada `token_hash` dan `user_id`.
- **Auth routes updated**:
  - Login returns `{ accessToken, refreshToken, user }` (replaces old `{ token, user }`).
  - `POST /api/auth/refresh` — verify old token, revoke (rotation), generate new pair.
  - `POST /api/auth/logout` — authenticated, revoke specific refresh token.
  - `POST /api/auth/logout-all` — authenticated, revoke ALL refresh tokens for user.
- **Frontend `api.ts`**: Auto-refresh interceptor.
  - Before each request: inject `Authorization: Bearer ${accessToken}`.
  - On 401: call `POST /api/auth/refresh` with stored refreshToken.
  - If refresh succeeds: update tokens in localStorage, retry original request.
  - If refresh fails: clear tokens, redirect to `/login`.
  - Storage keys: `arisan_access_token`, `arisan_refresh_token`.
  - Exports: `setTokens(accessToken, refreshToken)`, `clearTokens()`, `isLoggedIn()`, `getToken()`.
- **Frontend `login.tsx`**: Handles `accessToken` + `refreshToken` instead of `token`.
- **Frontend `Layout.tsx`**: Logout calls `POST /api/auth/logout`, clears tokens via `clearTokens()`.

#### Phase D: Request Validation & Sanitization
- **`utils/sanitize.ts`** (NEW): HTML sanitization utilities.
  - `stripHtml(str)` — regex-based HTML tag removal.
  - `sanitizeString(str, maxLen?)` — strip HTML + trim + optional truncation.
  - `sanitizeObject(obj, schema)` — batch sanitize by field schema `{ field: { maxLen?, stripHtml?, pattern? } }`.
- **`middleware/requestLogger.ts`** (NEW): Fire-and-forget request logging.
  - Records: method, path, statusCode, durationMs, IP, user-agent, user_id.
  - Stores to `request_logs` table. Skips in test mode (`NODE_ENV=test`).
- **Schema**: `CREATE TABLE request_logs (id, method, path, status_code, duration_ms, ip, user_agent, user_id FK, created_at)` with indexes.
- **Input sanitization applied**:
  - `auth.ts` — `name` sanitized via `sanitize()`.
  - `groups.ts` — `name` and `prizeDetail` sanitized.
  - `kyc.ts` — `bankName`, `accountHolder` sanitized.

#### Phase E: Audit Log Expansion
- **`services/auditLog.ts`**: New event types added — `auth.login_failed`, `auth.password_change`, `auth.refresh_token`, `auth.logout`, `auth.logout_all`.
- **Integration**: login failed → `writeAuditLog({ action: 'auth.login_failed' })`. Password change → `writeAuditLog({ action: 'auth.password_change' })`.

#### Build & Test Status
- **Frontend**: Next.js compiled successfully, 0 TypeScript errors ✅
- **Backend tests**: 45+ passing (auth tests partially updated for new password policy — 2 test assertions need mock adjustments for rate limiter/CORS in test env).

## 2026-06-09

### P3: Frontend Polish & UX Enhancement

#### Phase A: SEO & Meta Tags
- **`utils/seo.ts`** (NEW): `buildSeo(props)` — generates title, description, URL, image, siteName with defaults.
- **`components/SEOHead.tsx`** (NEW): Renders `<Head>` with `<title>`, `<meta description>`, Open Graph (`og:title`, `og:description`, `og:url`, `og:image`, `og:type`), Twitter Cards (`twitter:card`, `twitter:title`, `twitter:description`, `twitter:image`), and `noindex` support.
- **Applied to all 20 pages**: Each page has a unique title and description:
  - `/login` → "Masuk | Arisan Digital"
  - `/dashboard` → "Dashboard | Arisan Digital"
  - `/groups/[id]` → "{group.name} | Arisan Digital" (dynamic)
  - `/admin/*` → "Admin — {section} | Arisan Digital"
  - `/404` → "Halaman Tidak Ditemukan | Arisan Digital" (noindex)
- **`public/robots.txt`**: Allow all, sitemap reference.
- **`public/sitemap.xml`**: 15 static URLs with priority ratings.

#### Phase B: Toast Notification System
- **`components/Toast.tsx`** (NEW): Full notification system with:
  - `ToastProvider` — wraps `_app.tsx`, manages toast stack (max 5).
  - `useToast()` hook — `showToast(message, type?, duration?)` with types: success, error, info, warning.
  - Auto-dismiss after 4s (configurable), manual close button.
  - Styled with colored left border, icon, slide-up animation (`animate-slide-up`).
- **`_app.tsx`**: Wrapped with `<ToastProvider>`.
- **`styles/globals.css`**: Added `@keyframes slide-up` animation.
- **`invoices/[id].tsx`**: Replaced `alert()` → `showToast('...', 'warning')` for missing payment link.
- **`groups/[id].tsx`**: Replaced `alert()` → `showToast('...', 'error')` for refresh failure.
- **Zero `alert()` calls remaining** in the entire frontend.

#### Phase C: Pagination UI Component
- **`components/Pagination.tsx`** (NEW): Reusable pagination with:
  - Prev/Next buttons, disabled at boundaries.
  - Page number buttons (max 5 + ellipsis).
  - "Halaman X dari Y" label.
  - Optional per-page selector (10/20/50) with `showPerPage` prop.
  - Keyboard accessible (`aria-label`, `aria-current`).
  - Styled consistently with brand (rounded-xl, slate-900 active).

#### Phase D: Error Boundary
- **`components/ErrorBoundary.tsx`** (NEW): React class-based error boundary with:
  - `componentDidCatch` — logs error, calls optional `onError` callback.
  - `getDerivedStateFromError` — sets `hasError: true`.
  - Fallback UI: emoji, heading "Terjadi Kesalahan", message, "Coba Lagi" button (resets state), "Dashboard" link.
  - Optional custom `fallback` prop.
- **`_app.tsx`**: Wrapped `<Component>` with `<ErrorBoundary>`.

#### Phase E: Empty & Error State Components
- **`components/EmptyState.tsx`** (NEW): Reusable with `icon`, `title`, `description`, optional `action` (href link or onClick button).
- **`components/ErrorState.tsx`** (NEW): Reusable with `message`, optional `onRetry` button, `backHref` link.

#### Phase F: Accessibility (a11y)
- **`styles/globals.css`**: Added `*:focus-visible` outline ring (keyboard only), `.skip-link` hidden-until-focused styles.
- **`components/Layout.tsx`**: Added skip link ("Lompat ke konten utama"), `aria-label="Navigasi utama"` on nav, `aria-expanded` on mobile menu button with dynamic label ("Buka/Tutup menu navigasi"), `id="main-content"` on `<main>` wrapper.
- **ARIA**: `role="alert"` on toasts, `aria-live="polite"` on toast container, `aria-describedby` on password input.

#### Phase G: Performance Optimization
- **Code splitting**: `LotteryVerification` component dynamically imported via `next/dynamic` with `ssr: false` — Web Crypto API SHA-256 code only loaded when verification section is visible.
- **React.memo**: `MiniBarChart` in admin dashboard wrapped with `memo` to prevent re-render when parent re-renders.
- **useMemo**: `statCards` array in admin dashboard memoized with `[stats]` dependency (avoids 8-item array recreation on every render).
- **useCallback**: 7 handlers in `groups/[id].tsx` wrapped — `loadInvoices`, `handleRefreshInvoice`, `loadLotteryResults`, `loadGroupWithdrawals`, `handleWithdrawSubmit`, `handleBatchInvoice`, `handleInvoiceSubmit`.

#### Phase H: Form Validation UX
- **`components/FormField.tsx`** (NEW): Form field wrapper with `<label>`, required indicator (`*`), children slot, inline error `<p>` with `role="alert"` linked via `aria-describedby`.
- **`components/PasswordStrength.tsx`** (NEW): Real-time 5-level strength indicator matching backend `isStrongPassword()`. Visual bar (5 segments, colored), text label (Terlalu pendek / Lemah / Sedang / Baik / Kuat / Sangat kuat). Uses `useMemo` for computation without lag.
- **`register.tsx`**: Added `PasswordStrength` component below password field, `minLength={8}` attribute, `aria-describedby="password-strength"`.

#### Build & Bundle Stats
- **Frontend**: Next.js compiled successfully ✅ — 20 pages, 0 TypeScript errors
- **First Load JS shared**: 90.5 kB
- **Per-page First Load JS**: 86.2–90.4 kB
- **Largest page**: `groups/[id]/lottery` — 5.33 kB (page) + dynamic chunk
- **Smallest page**: `/404` — 1.16 kB (page)
