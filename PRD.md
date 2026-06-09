# PRD - Product Requirements Document

## 1. Ringkasan Produk
Aplikasi Arisan Digital adalah platform web untuk mengelola arisan uang dan arisan barang secara modern, aman, dan transparan. Platform ini menghadirkan pengalaman digital untuk Super Admin, Ketua Arisan, dan Anggota Arisan, dengan fitur KYC, pembayaran otomatis, randomizer undian, dan pencairan dana terkontrol.

## 2. Tujuan Produk
* Menyederhanakan manajemen arisan tradisional lewat platform digital.
* Menjamin keamanan dan transparansi pembayaran menggunakan sistem escrow dan payment gateway.
* Menyediakan mekanisme KYC untuk validasi identitas dan rekening.
* Mengotomatisasi alur faktur, penalti keterlambatan, komisi ketua, dan pencairan dana.
* Menjadi basis untuk skala Web-to-Mobile di fase berikutnya.

## 3. Masalah yang Diselesaikan
* Arisan tradisional sering bergantung pada kepercayaan pribadi, berisiko penipuan.
* Pembayaran manual dan pencatatan arisan rentan kesalahan.
* Proses pengundian dan pencairan dana kurang transparan.
* Verifikasi identitas peserta arisan sulit dilakukan tanpa sistem terpusat.

## 4. Persona Pengguna
1. **Super Admin**
   * Ingin memverifikasi KYC, mengelola platform, menyetujui pencairan dana, melihat analytics, dan mengatur biaya.
2. **Ketua Arisan**
   * Ingin membuat kelompok, mengundang anggota, mengatur komisi, mengelola undian, dan mengajukan pencairan dana.
3. **Anggota Arisan**
   * Ingin bergabung ke kelompok, membayar iuran, melihat jadwal, dan menerima notifikasi hasil undian.

## 5. Fitur Utama
### 5.1 Otentikasi & KYC
* Pendaftaran email dan kata sandi.
* Upload KTP, selfie KTP, data rekening bank (nama bank, nomor rekening, pemilik rekening).
* Status KYC: Pending, Disetujui, Ditolak.
* Aktivasi pengguna setelah verifikasi KYC.
* Informasi bank digunakan untuk pencairan dana pemenang.

### 5.2 Manajemen Kelompok Arisan
* Pembuatan kelompok baru dengan tipe uang atau barang.
* Penentuan siklus (mingguan/bulanan), jumlah anggota maksimal, nominal iuran, dan komisi ketua.
* Invite link atau kode undangan.
* Persetujuan anggota oleh Ketua Arisan.
* Status kelompok: Aktif, Paused, Selesai.

### 5.3 Invoice & Pembayaran
* Pembuatan tagihan otomatis per periode iuran.
* Integrasi payment gateway untuk Virtual Account, E-Wallet, QRIS.
* Perhitungan Biaya Admin Platform dan komisi ketua.
* Denda keterlambatan otomatis berdasarkan aturan grup.
* Status invoice: Unpaid, Paid, Overdue.

### 5.4 Randomizer Undian
* Hanya peserta yang sudah **membayar invoice** periode berjalan yang layak ikut (eligible).
* Pengundian dengan algoritma **provably fair** berbasis SHA-256:
  - `server_seed` digenerate dan hash-nya (`server_seed_hash`) disimpan sebagai commitment sebelum draw.
  - `client_seed` dapat diisi oleh Ketua (atau auto-generate).
  - `nonce` increment otomatis per undian.
  - Pemenang ditentukan dari `SHA-256(server_seed + client_seed + nonce) % eligible_count`.
  - `server_seed` di-reveal setelah draw untuk verifikasi.
* Halaman dedicated `/groups/[id]/lottery` dengan animasi highlight anggota.
* Hasil undian menampilkan seed data lengkap.
* Verifikasi mandiri client-side via Web Crypto API.
* Pencegahan duplikasi: satu undian per periode.

### 5.5 Pencairan & Disbursement
* Pengajuan permintaan pencairan oleh Ketua via **modal form** (tanpa `prompt()`/`alert()`).
* Default jumlah = total pembayaran paid untuk periode tersebut.
* Notifikasi ke Super Admin (via dashboard stats).
* Approval atau penolakan pencairan via **confirmation modal**.
* Transfer dana via API disbursement payment gateway.
* Riwayat pencairan tersedia di halaman `/withdrawals` dengan filter status.

### 5.6 Security & Autentikasi
* **Password policy**: minimal 8 karakter, harus mengandung huruf besar, huruf kecil, digit, dan karakter spesial.
* **Account lockout**: 5 gagal login → akun terkunci 15 menit (persisten di database).
* **JWT access token**: expiry 30 menit.
* **Refresh token**: opaque 40-byte, hash SHA-256 di DB, expiry 7 hari, revokable, rotation tiap refresh.
* **Rate limiting**: global (200/15m), login (10/15m), register (5/15m), admin (50/15m).
* **Security headers**: Content Security Policy (CSP), HSTS, X-Frame-Options DENY, X-Content-Type-Options nosniff.
* **CORS**: strict hanya ke frontend URL.
* **Body size limit**: 1MB.
* **HTML sanitization**: semua input string di-strip HTML tags untuk cegah XSS.
* **Request logging**: semua request dicatat (method, path, status, duration, IP, user-agent).
* **File upload**: validasi MIME type (bukan cuma ekstensi).

### 5.7 API Response Standard
* Semua response API mengikuti format standar:
  - **Success**: `{ success: true, data: ... }` (opsional `pagination` pada list endpoints)
  - **Error**: `{ success: false, error: "message", code: "ERROR_CODE" }`
* Input validation terpusat dengan kode error spesifik (`REQUIRED`, `INVALID_EMAIL`, `DUPLICATE_EMAIL`, dll.)
* Global error handler menangkap `ValidationError` dan async error secara otomatis.
* Pagination konsisten dengan `parsePagination()` dan `buildPaginationMeta()`.
* Frontend menggunakan shared API helper `utils/api.ts` untuk otomatis unwrap response dan inject auth token.

### 5.8 Frontend Polish
* **SEO**: Setiap halaman memiliki `<title>` dan `<meta description>` unik, Open Graph tags untuk social sharing, `robots.txt` + `sitemap.xml`.
* **Toast notifications**: Notifikasi real-time (success/error/info/warning) untuk feedback aksi pengguna, menggantikan `alert()`.
* **Pagination**: Komponen reusable untuk navigasi halaman di semua list endpoint.
* **Error handling**: Error boundary mencegah satu komponen crash merusak seluruh halaman. Komponen `ErrorState` dan `EmptyState` untuk UX konsisten.
* **Accessibility**: Skip link, keyboard focus ring, ARIA labels, semantic HTML.
* **Form validation**: Inline error messages, password strength indicator real-time (5 level).
* **Performance**: Code splitting untuk komponen berat (SHA-256 verification), memoization untuk cegah re-render tidak perlu.

## 6. Batasan dan Asumsi
* Versi awal fokus pada platform web.
* Integrasi payment gateway mengutamakan Midtrans, Xendit, atau Tripay.
* KYC dapat dilakukan manual pada fase pertama.
* Penyimpanan berkas KYC berada di AWS S3 atau GCS.

## 7. Acceptance Criteria
* Akun baru tidak dapat bertransaksi sebelum KYC disetujui.
* Ketua dapat membuat grup dan mengundang anggota.
* Invoice dibuat dan dapat dibayar lewat payment gateway yang terintegrasi.
* Hanya anggota lunas yang ikut pengundian.
* Super Admin dapat menyetujui pencairan dana.

## 8. Metric Keberhasilan
* Presentase pengguna dengan KYC lengkap.
* Kecepatan pembuatan kelompok dan invoice.
* Persentase pembayaran tepat waktu.
* Waktu rata-rata approval pencairan.
* Jumlah transaksi dan nilai arisan yang diproses.
