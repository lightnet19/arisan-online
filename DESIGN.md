# DESIGN - Desain UI/UX Aplikasi Arisan Digital

## 1. Prinsip Desain
* Bersih, mudah dipahami, dan fokus pada kepercayaan pengguna.
* Mobile-first dan responsif.
* Navigasi sederhana untuk tiga peran utama.
* Visualisasi status iuran, pengundian, dan pencairan dana.
* Aksesibilitas: kontras tinggi, ukuran teks legible, label jelas.

## 2. Persona & Journey
### 2.1 Super Admin
* Onboarding ke dashboard verifikasi KYC.
* Memantau status platform, analitik, dan permintaan pencairan.

### 2.2 Ketua Arisan
* Buat grup baru dengan form terstruktur.
* Invite anggota via kode atau link.
* Kelola iuran, pantau pembayaran, dan jalankan undian.

### 2.3 Anggota Arisan
* Lengkapi profil dan KYC.
* Bergabung ke grup, lihat invoice, bayar, dan terima hasil.

## 3. User Flow
### 3.1 Login / Registrasi
* Halaman utama dengan pilihan "Daftar" dan "Login".
* Register flow: email, nama, password (8+ chars, uppercase, lowercase, digit, special), upload KYC.
* Login flow: email + password. Setelah 5 gagal login, akun terkunci 15 menit.
* Auto-refresh token: setelah login, frontend menyimpan `accessToken` (30m) + `refreshToken` (7d). Jika access token expired, `api.ts` auto-refresh via `POST /api/auth/refresh`.
* Logout: revoke refresh token (single device) atau semua device.
* Password change: dari dashboard, user bisa ganti password via `POST /api/auth/change-password`.
* Status KYC ditampilkan di dashboard.

### 3.2 Dashboard
* Ringkasan grup aktif, pembayaran tertunda, dan pengumuman.
* Notifikasi tugas penting (bayar invoice, verifikasi KYC, undian tersedia).

### 3.3 Pembuatan Grup
* Form pembuatan grup dengan field:
  - Nama grup
  - Tipe arisan (uang / barang)
  - Nominal iuran
  - Siklus (minggu/bulan)
  - Max anggota
  - Komisi ketua
  - Deskripsi hadiah atau barang
* Tombol simpan dan generasi kode undangan.

### 3.4 Halaman Group Detail
* Daftar anggota dan status KYC mereka.
* Status keuangan periode berjalan.
* Tombol aksi: Buat invoice, Jalankan undian, Ajukan pencairan.

### 3.5 Invoice dan Pembayaran
* Tabel invoice dengan status, jatuh tempo, dan total.
* Tombol "Bayar" memicu modal checkout gateway.
* Informasi ringkasan biaya: iuran pokok, biaya platform, denda, total.
* **Buat invoice via modal** (tanpa `prompt()`).

### 3.6 Pengundian
* Halaman dedicated **`/groups/[id]/lottery`** dengan:
  - Input nomor periode dan optional client seed.
  - Tombol "Cek Anggota Eligible" menampilkan daftar anggota yang sudah membayar.
  - **Animasi highlight** nama anggota bergilir saat pengocokan.
  - Hasil undian: nama pemenang dalam card gradient emerald.
  - **Data provably fair**: server_seed_hash, client_seed, server_seed (revealed), nonce, eligible count.
  - **Verifikasi mandiri**: input seed data → hitung SHA-256 client-side via Web Crypto API → bandingkan hash.

### 3.7 Pencairan Dana
* **Modal form** untuk pengajuan pencairan (bukan `prompt()`).
* Default amount = total pembayaran paid periode tersebut.
* **Confirmation modal** untuk admin approve/reject (bukan action langsung).
* Riwayat pencairan di halaman `/withdrawals` dengan filter status dan group link.

## 4. Struktur Halaman Utama
1. Login / Register
2. Dashboard
3. Profile & KYC status
4. Group creation
5. Group detail
6. Invoice detail
7. **Lottery page** (`/groups/[id]/lottery`) — dedicated undian dengan animasi & verifikasi
8. **Lottery history** (`/lottery-history`) — riwayat undian semua grup
9. **Withdrawal request** (modal di group detail)
10. **Withdrawal history** (`/withdrawals`) — riwayat pencairan
11. Admin dashboard (`/admin`) — statistik
12. Admin KYC approval
13. Admin withdrawal approval
14. Admin users list
15. Admin audit logs

## 5. Pattern & Komponen UI
* Header global dengan navigasi dan badge notifikasi.
* Sidebar / tab untuk akses cepat grup.
* Cards summary untuk ringkasan finansial.
* Tables untuk invoice, anggota, dan riwayat.
* Modals untuk upload file, verifikasi, dan pembayaran.
* Stepper untuk form KYC dan pembuatan grup.

## 6. Visual & Branding
* Warna utama: biru/emerald untuk trust dan keandalan.
* Warna sekunder: oranye/kuning untuk status penting dan pengingat.
* Typography: font sans-serif modern, ukuran responsif.
* Ikon simpel untuk KYC, pembayaran, undian, dan pencairan.

## 7. Komponen UI
### 7.1 Existing Components
* `Layout.tsx` — Navbar sticky dengan KYC badge, mobile hamburger menu (`aria-expanded`), skip link keyboard, `aria-label` navigasi.
* `Skeleton.tsx` — Loading skeleton: `CardSkeleton`, `TableRowSkeleton`, `DetailSkeleton`, `ListSkeleton`.
* `ConfirmModal.tsx` — Modal konfirmasi dengan loading state, cancel + confirm buttons.

### 7.2 New Components (P3)
* `SEOHead.tsx` — Head injection untuk title, meta description, Open Graph, Twitter Cards.
* `Toast.tsx` — Context-based toast notification (success/error/info/warning), auto-dismiss, stacked bottom-right.
* `Pagination.tsx` — Navigasi halaman dengan prev/next, page numbers, ellipsis, per-page selector.
* `ErrorBoundary.tsx` — React class-based error boundary dengan fallback UI (retry + dashboard link).
* `EmptyState.tsx` — Komponen untuk empty data: icon, title, description, optional CTA button/link.
* `ErrorState.tsx` — Komponen untuk error: message, retry button, back link.
* `FormField.tsx` — Form field wrapper dengan label, required indicator, inline error message.
* `PasswordStrength.tsx` — Real-time password strength indicator (5 levels, cocok dengan `isStrongPassword()` backend).
* `LotteryVerification.tsx` — Client-side SHA-256 verification, dynamically imported (code splitting).

### 7.3 KYC Components
* Upload KTP dan selfie KTP dengan preview gambar.
* Drop zone file upload (drag-and-drop).
* Bank name dropdown, account holder field, account number field.
* Status badge: approved (green), pending (amber), rejected (red).

## 8. API Response Format
* Frontend menggunakan shared API helper (`utils/api.ts`) yang otomatis:
  - Inject JWT token ke setiap request.
  - Auto-refresh token pada 401 via `POST /api/auth/refresh`.
  - Unwrap response `{ success: true, data: ... }` → langsung `data`.
  - Extract error message dari `{ success: false, error: "..." }` → throw Error.
* Error handling frontend: try/catch di setiap komponen yang melakukan API call.
* Loading states menggunakan komponen `Skeleton.tsx` (`CardSkeleton`, `ListSkeleton`, `DetailSkeleton`).
* Konfirmasi aksi menggunakan komponen `ConfirmModal.tsx` (bukan `confirm()` browser).
* Notifikasi menggunakan `useToast()` hook (bukan `alert()` browser).

## 8. API Response Format
* Frontend menggunakan shared API helper (`utils/api.ts`) yang otomatis:
  - Inject JWT token ke setiap request.
  - Unwrap response `{ success: true, data: ... }` → langsung `data`.
  - Extract error message dari `{ success: false, error: "..." }` → throw Error.
* Error handling frontend: try/catch di setiap komponen yang melakukan API call.
* Loading states menggunakan komponen `Skeleton.tsx` (`CardSkeleton`, `ListSkeleton`, `DetailSkeleton`).
* Konfirmasi aksi menggunakan komponen `ConfirmModal.tsx` (bukan `confirm()` browser).
* Preview file setelah upload.
* Status kartu: Pending, Approved, Rejected.
* Guide text untuk foto yang jelas.

## 8. Responsiveness
* Grid satu kolom untuk layar kecil.
* Dua-tiga kolom untuk layar desktop.
* Tombol besar untuk aksi utama di mobile.

## 9. Tracking Perubahan & Prototipe
* Simpan desain komponen dalam pattern library.
* Gunakan Figma / Miro untuk prototipe jika tersedia.
* Dokumentasikan flow utama pada Sketchbook atau Notion.
