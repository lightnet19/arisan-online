# SECURITY - Keamanan Aplikasi Arisan Digital

## 1. Tujuan Keamanan
* Menjaga kerahasiaan, integritas, dan ketersediaan data pengguna.
* Melindungi dana dan alur pembayaran.
* Mencegah akses tidak sah dan manipulasi transaksi.
* Memastikan kepatuhan terhadap praktik keamanan dasar.

## 2. Keamanan Autentikasi & Otorisasi
* Autentikasi email/password dengan hashing (bcrypt 10 rounds).
* **Password strength policy**: minimal 8 karakter, wajib huruf besar, huruf kecil, digit, dan karakter spesial (`isStrongPassword()` di `utils/validate.ts`).
* **Account lockout**: 5 gagal login → akun terkunci 15 menit (kolom `failed_login_attempts` dan `locked_until` di tabel `users`).
* **JWT access token**: expiry 30 menit, ditandatangani dengan `JWT_SECRET`.
* **Refresh token**: opaque token 40-byte, disimpan hash SHA-256 di tabel `refresh_tokens`, expiry 7 hari, bisa di-revoke.
* **Token rotation**: setiap refresh, token lama di-revoke dan token baru digenerate.
* **Logout**: single device (revoke satu token) atau all devices (revoke semua token user).
* **Password change**: endpoint `POST /api/auth/change-password` — verifikasi current password, validasi new password, audit log.
* **Rate limiting** (`middleware/rateLimiter.ts`):
  - Global: 200 request / 15 menit per IP.
  - Login: 10 attempts / 15 menit per IP.
  - Register: 5 attempts / 15 menit per IP.
  - Admin: 50 request / 15 menit per IP.
  - Rate limit info tersedia di headers `RateLimit-*`.
* Session management menggunakan JWT stateless + refresh token DB-based.
* Role based access control (RBAC): Super Admin, Ketua Arisan, Anggota.
* Endpoint API dilindungi dan memvalidasi role sebelum menjalankan aksi.

## 3. Keamanan KYC
* Upload file dienkripsi saat transit (HTTPS).
* **MIME type validation**: multer `fileFilter` memvalidasi MIME type (`image/jpeg`, `image/png`, `application/pdf`) — bukan hanya ekstensi file.
* Batas ukuran file: 5MB.
* Metadata file disimpan di database, berkas sebenarnya di object storage.
* Akses file hanya melalui signed URL berjangka waktu.
* Proses verifikasi manual dijaga agar hanya Super Admin yang dapat mengubah status.

## 4. Data Protection
* Data sensitif seperti nomor rekening dan informasi identitas disimpan secara aman.
* Enkripsi at-rest untuk database dan storage jika tersedia.
* Backup database terenkripsi.
* Minimalisasi data pribadi yang disimpan.

## 5. Keamanan Payment Gateway
* Semua komunikasi ke payment gateway menggunakan HTTPS.
* Validasi signature webhook dari payment provider.
* Simpan hanya metadata transaksi, bukan data kartu.
* Gunakan metode pembayaran tokenized/virtual account.
* Transaksi dan status invoice diverifikasi ulang sebelum pembaruan state.

## 6. Akses Infrastruktur
* Backend dan database hanya dapat diakses oleh layer yang berwenang.
* Gunakan VPC / private subnet untuk database (RDS / Cloud SQL).
* Akses administratif terbatas pada tim terverifikasi.
* Kunci akses dan secret disimpan di secret manager.

## 7. Security Headers & Middleware
* **Helmet** (`middleware/security.ts`):
  - `contentSecurityPolicy` — allow 'self', API_BASE, FRONTEND_URL. Script nonce-based.
  - `strictTransportSecurity` (HSTS) — max-age 1 year, includeSubDomains.
  - `referrerPolicy` — `strict-origin-when-cross-origin`.
  - `xFrameOptions` — DENY.
  - `xContentTypeOptions` — nosniff.
  - `hidePoweredBy` — hapus header `X-Powered-By`.
  - `dnsPrefetchControl` — disabled.
* **CORS** — strict ke `FRONTEND_URL` saja (dari env), methods: GET/POST/PATCH/DELETE.
* **Body size limit** — `express.json({ limit: '1mb' })` — mencegah DoS via payload besar.
* **Global rate limiter** — 200 request / 15 menit per IP (sebelum routing).

## 8. Audit, Logging, dan Monitoring
* Catat event penting: login, login_failed, password_change, refresh_token, logout, upload KYC, approve KYC, create group, payment callback, **draw lottery (dengan seed data)**, withdrawal approval.
* Log harus menghindari perekaman data sensitif lengkap.
* **Request logging middleware** (`middleware/requestLogger.ts`):
  - Mencatat method, path, status code, duration (ms), IP, user-agent, user_id.
  - Disimpan ke tabel `request_logs`.
  - Tidak mencatat request body atau query params yang sensitif.
* Monitor error rate, failed login attempts, suspicious behavior.
* Setup alert untuk kegagalan integrasi payment dan permintaan withdrawal abnormal.
* **Global error handler** (`app.ts`) menangkap `unhandledRejection` dan async errors — memastikan tidak ada error yang terlewat.
* **Audit log service** (`services/auditLog.ts`) — pencatatan semua event penting ke tabel `audit_logs`.

## 9. Input Validation & Sanitization
* Semua input divalidasi terpusat melalui `utils/validate.ts`:
  - `required()` — memastikan field tidak kosong.
  - `isEmail()` — validasi format email.
  - `isLength()` — batasan panjang string.
  - `isPositiveInt()` / `isPositiveNumber()` — validasi numerik.
  - `isIn()` — validasi enum value.
  - `isStrongPassword()` — validasi kekuatan password (8+ chars, uppercase, lowercase, digit, special).
  - `sanitize()` — trim whitespace + strip HTML tags.
* **Sanitization utility** (`utils/sanitize.ts`):
  - `stripHtml(str)` — hapus semua HTML tags (cegah XSS).
  - `sanitizeString(str, maxLen?)` — strip HTML + trim + truncate.
  - `sanitizeObject(obj, schema)` — sanitasi multiple fields berdasarkan schema.
  - Digunakan di: auth (name), groups (name, prizeDetail), kyc (bankName, accountHolder).
* ValidationError dengan kode spesifik (`REQUIRED`, `INVALID_EMAIL`, `WEAK_PASSWORD`, `INVALID_ID`, dll.).
* Global error handler otomatis mengembalikan `{ success: false, error, code }` untuk semua ValidationError.
* Error codes digunakan frontend untuk handling yang lebih presisi.

## 10. Provably Fair (Transparansi Undian)
* Algoritma undian menggunakan **SHA-256** untuk memastikan transparansi:
  - **Commitment**: `server_seed_hash` (SHA-256 dari server seed) disimpan di database SEBELUM draw.
  - **Participation**: `client_seed` dapat diisi oleh Ketua (tidak diketahui server sebelumnya).
  - **Nonce**: increment otomatis, mencegah replay attack.
  - **Reveal**: `server_seed` di-reveal setelah draw.
  - **Verification**: siapa pun dapat memverifikasi dengan menghitung `SHA-256(server_seed + client_seed + nonce) % eligible_count` dan mencocokkan dengan pemenang.
* Web Crypto API digunakan untuk verifikasi client-side.
* Pencegahan duplikasi: satu undian per periode per grup.

## 11. Keamanan Aplikasi Web
* Gunakan HTTPS/TLS secara default.
* **Content Security Policy (CSP)** via helmet — batasi sumber script, style, connect, img.
* Lindungi terhadap XSS: HTML sanitization di semua input string.
* Lindungi terhadap SQL Injection: semua query menggunakan parameterized (`$1`, `$2`) — tidak ada string interpolation.
* Lindungi terhadap clickjacking: `X-Frame-Options: DENY`.
* Lindungi terhadap MIME sniffing: `X-Content-Type-Options: nosniff`.
* Atur Content Security Policy (CSP) secara ketat.

## 12. Kepatuhan & Privasi
* Jelaskan penggunaan data dalam privacy policy.
* Beri pengguna informasi tentang penyimpanan KYC dan pemrosesan pembayaran.
* Hapus atau anonimisasi data saat sudah tidak diperlukan sesuai kebijakan retensi.

## 13. Pengujian Keamanan
* Audit kode secara berkala.
* Jalankan static analysis untuk dependency vulnerabilities.
* Uji penetration sederhana untuk endpoint sensitif.
* Verifikasi alur approval dan payout untuk memastikan tidak ada privilege escalation.
* Security audit script: `npm run security:audit` (mengecek helmet headers, CORS, rate limiting, body size limit, file upload MIME).
