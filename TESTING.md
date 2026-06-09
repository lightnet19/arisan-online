# TESTING - Strategi Pengujian Aplikasi Arisan Digital

## 1. Tujuan Testing
* Memastikan fitur berjalan sesuai kebutuhan.
* Menangkap regresi fungsional dan bug keamanan.
* Memverifikasi integrasi payment gateway dan storage.
* Menjaga kualitas saat deploy ke environment staging/production.

## 2. Skenario Pengujian
### 2.1 Unit Testing
* Validasi fungsi business logic: perhitungan biaya, denda, eligibilitas peserta.
* Test boundary conditions untuk komisi, denda, jumlah anggota.
* Mock integrasi dengan payment gateway dan storage.

### 2.2 Integration Testing
* Alur end-to-end antara API, database, dan payment callback.
* KYC upload -> verifikasi -> aktifasi pengguna.
* Pembuatan grup -> pendaftaran anggota -> invoice -> payment status -> undian -> withdrawal.

### 2.3 API Contract Testing
* Validasi response shape untuk semua provider payment gateway.
* Signature webhook validation (Xendit, Midtrans, Tripay, Duitku).
* Response format standar `{ success: true, data: ... }` dan error codes.

### 2.4 End-to-End Testing
* Simulasikan alur pengguna penuh di UI.
* Pastikan halaman login, pendaftaran, invoice, dan undian berfungsi.
* Verifikasi notifikasi dan status real-time.

### 2.5 Security Testing
* Pengetesan input validation untuk XSS, SQL injection.
* Validasi autentikasi dan otorisasi role.
* Uji signature webhook dan protected route.

### 2.6 Performance Testing
* Load test API kritis: login, invoice creation, payment callback.
* Verifikasi respon backend di bawah beban grup besar.

## 3. Tooling dan Environment
* Backend: Jest + ts-jest + Supertest — **6 test suites, 63 tests**.
  - `api/auth.test.ts` (8 tests) — Auth API validation.
  - `invoiceService.test.ts` (9 tests) — Platform fee, late penalty.
  - `lotteryService.test.ts` (5 tests) — Provably fair verification.
  - `providers.test.ts` (20 tests) — Contract tests for all 4 payment providers.
  - `signatures.test.ts` (13 tests) — Webhook signature validation.
  - `paymentFlow.test.ts` (11 tests) — Full E2E flow with mocked DB.
* Frontend: Cypress (10 E2E tests — installed, not yet run).
* CI pipeline menjalankan test suite di setiap pull request.
* Gunakan database testing terisolasi.

## 4. Contoh Kasus Uji
### 4.1 Auth & KYC
* Pengguna baru tidak dapat melakukan transaksi sebelum KYC disetujui.
* Upload KTP selfi gagal jika format file tidak valid.
* Pengguna dengan KYC ditolak diberi penjelasan.

### 4.2 Manajemen Grup
* Ketua dapat membuat grup dengan nilai iuran valid.
* Grup tipe barang menyimpan deskripsi hadiah.
* Organiser dapat mengundang anggota dan melihat status mereka.

### 4.3 Invoice & Pembayaran
* Tagihan dibuat otomatis setiap periode.
* Total invoice mencakup biaya platform dan komisi ketua.
* Status invoice berubah dari unpaid ke paid setelah callback.
* Denda keterlambatan dihitung sesuai aturan.

### 4.4 Randomizer
* Hanya anggota lunas ikut undian.
* Sistem menyimpan hasil undian dan menampilkan pemenang.
* Pengundian tidak dapat dijalankan jika grup belum memenuhi syarat.
* **Provably fair**: hash cocok antara `SHA-256(server_seed + client_seed + nonce)` dengan data yang disimpan.
* **Duplicate prevention**: undian untuk periode yang sama ditolak.
* **Animasi**: highlight nama anggota berubah secara visual selama proses undian.
* **Verifikasi client-side**: input seed data di halaman hasil → hash via Web Crypto API → hasil sesuai.

### 4.5 Withdrawal
* Permintaan pencairan hanya dapat diajukan oleh Ketua setelah undian.
* **Modal form** menggantikan `prompt()` — field amount opsional (default total paid).
* Super Admin dapat approve atau reject via **confirmation modal**.
* Setelah approve, status withdrawal terupdate dan payout dicatat.
* Riwayat pencairan tersedia di `/withdrawals` dengan filter status.
* Withdrawal untuk lottery result yang sama hanya bisa sekali.

### 4.6 Security & Auth (P2)
* **Password strength**: password `abc123` → 400 WEAK_PASSWORD. Password `Abcdef1!` → valid.
* **Account lockout**: 5x wrong password → 423 ACCOUNT_LOCKED. Correct password after lock → masih 423.
* **Rate limiting**: 15+ login attempts → 429 Too Many Requests.
* **Security headers**: X-Frame-Options: DENY, X-Content-Type-Options: nosniff, CSP: present, HSTS: present.
* **CORS**: request dari origin tidak dikenal → blocked.
* **Refresh token**: refresh valid → 200 + new tokens. Refresh revoked/expired → 401.
* **Logout**: revoke token, reuse → 401.
* **XSS sanitization**: group name `<script>alert('xss')</script>` → disimpan sebagai teks biasa.

### 4.7 Frontend Polish (P3)
* **SEO**: Setiap halaman punya `<title>` unik. Meta description dan Open Graph tags ada di semua halaman.
* **Toast**: Aksi sukses (create group, submit KYC, dll) menampilkan toast hijau. Aksi error menampilkan toast merah. Tidak ada `alert()` yang tersisa.
* **Pagination**: Navigasi halaman muncul di semua list endpoint. Prev/Next disabled pada boundary.
* **Error Boundary**: Navigasi ke halaman dengan error → fallback UI muncul, halaman lain tetap jalan.
* **Empty State**: List kosong menampilkan EmptyState dengan CTA yang relevan.
* **Keyboard**: Tab melalui halaman → focus ring terlihat, skip link muncul.
* **Password Strength**: Register page menampilkan strength bar real-time saat mengetik password.
* **Performance**: Dynamic import LotteryVerification hanya load saat dibutuhkan. MiniBarChart tidak re-render tanpa perlu.

## 5. Release Testing
* Regression suite untuk fitur kritis.
* Smoke test setelah deploy staging.
* Checklist QA sebelum production: KYC flow, pembayaran, randomizer, payout.

## 6. Otomatisasi
* Jalankan unit dan integration tests pada pre-commit / PR.
* Jalankan E2E smoke test pada staging deploy.
* Laporkan coverage dan kegagalan ke pipeline.

## 7. Quality Gates
* Coverage minimal pada layer kritis.
* Tidak ada query langsung tanpa validasi.
* Semua endpoint utama harus memiliki tests.
