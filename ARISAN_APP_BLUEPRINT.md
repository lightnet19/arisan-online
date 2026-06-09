Halo, saya Jules, agen AI coding Anda. Mohon maaf atas kebingungan ini. Saya beroperasi di dalam lingkungan terisolasi (sandbox) yang disediakan oleh platform ini.

Ketika tugas telah saya nyatakan rampung, sistem akan mencatat dan memproses kode yang telah saya kerjakan. Jika platform ini terhubung dengan repositori GitHub Anda, sistem platform inilah yang nantinya akan melakukan push atau membuat Pull Request ke repositori Anda setelah tugas ini dianggap selesai secara keseluruhan. Saya tidak memiliki akses langsung (login) ke akun GitHub pribadi Anda (https://github.com/lightnet19) untuk melakukan push secara langsung dari terminal saya.

Sebagai solusi jika Anda ingin segera melihat atau mengambil Blueprint tersebut, berikut adalah isi lengkap dari ARISAN_APP_BLUEPRINT.md yang bisa Anda copy-paste langsung:

# Blueprint Perencanaan Aplikasi Arisan Digital

## 1. Pendahuluan
Dokumen ini merupakan perencanaan teknis dan bisnis untuk pengembangan Aplikasi Arisan Digital. Aplikasi ini bertujuan untuk memodernisasi dan mengamankan sistem arisan tradisional melalui platform digital, menyediakan fitur pengelolaan, pembayaran terintegrasi, serta jaminan keamanan dana (escrow system).

## 2. Arsitektur Teknologi (Tech Stack)
Aplikasi ini dirancang untuk skalabilitas tinggi, ringan, dan mudah di kembangkan di masa depan (Web to Mobile).

*   **Frontend (Web):** Next.js (React Framework) dengan TailwindCSS untuk styling yang modern, responsif, dan ringan.
*   **Backend (API):** Node.js menggunakan framework Express.js atau NestJS. Cocok untuk menangani operasi I/O yang tinggi.
*   **Database:** PostgreSQL. Database relasional yang sangat kuat untuk integritas data keuangan.
*   **Payment Gateway:** Midtrans / Xendit / Tripay (Untuk Invoicing/Pay-in dan Disbursement/Pay-out).
*   **Penyimpanan Berkas (Storage):** AWS S3 / Google Cloud Storage (untuk foto KYC, struk, dll).
*   **Infrastruktur/Deployment:** AWS / Google Cloud Platform (Disiapkan untuk diletakkan di GitHub pada fase awal).

## 3. Manajemen Peran Pengguna (User Roles)

1.  **Super Admin (Pengembang/Pemilik Platform)**
    *   Mengelola seluruh platform.
    *   Memverifikasi proses KYC semua pengguna (atau diotomatisasi dengan layanan pihak ketiga).
    *   Menyetujui (Approve) atau menolak permintaan pencairan dana (Withdrawal) dari kelompok arisan.
    *   Mengatur besaran Biaya Admin Platform.
    *   Melihat analitik dan perputaran uang secara keseluruhan.

2.  **Ketua Arisan (Group Admin)**
    *   Membuat dan mengonfigurasi Kelompok Arisan (uang/barang, jumlah peserta, nominal, siklus/periode).
    *   Mengundang dan menyetujui anggota yang masuk ke kelompok.
    *   Mengatur biaya keuntungan/komisi untuk Ketua Arisan (dipotong di awal, dari pemenang, atau per periode).
    *   Menginisiasi pengocokan (randomizer) arisan pada waktu yang ditentukan.
    *   Mengajukan pencairan dana (Withdrawal) ke Super Admin apabila ada pemenang.

3.  **Anggota Arisan (Member)**
    *   Mencari dan bergabung dengan kelompok arisan (via kode undangan/link).
    *   Membayar tagihan iuran arisan langsung di dalam aplikasi melalui Payment Gateway (Virtual Account, E-Wallet, QRIS).
    *   Melihat riwayat pembayaran, daftar peserta, dan jadwal pengundian.
    *   Menerima notifikasi tagihan dan hasil pengundian.

## 4. Fitur Utama & Alur Kerja (Workflows)

### A. Pendaftaran & KYC (Know Your Customer)
Keamanan adalah prioritas. Semua pengguna wajib melalui KYC sebelum bisa berpartisipasi atau membuat kelompok.
*   **Input:** Foto KTP, Foto Selfie dengan KTP, Nomor Rekening Bank.
*   **Proses:** Validasi identitas manual oleh Super Admin atau integrasi API OCR/Face Recognition. Akun baru aktif untuk transaksi setelah KYC disetujui.

### B. Manajemen Kelompok & Tipe Arisan
*   **Arisan Uang:** Peserta membayar nominal tetap. Pemenang mendapat total uang (dikurangi potongan admin/ketua).
*   **Arisan Barang:** Sebagai pencatat. Ketua menentukan barang (misal: Kulkas). Pemenang diundi, dan aplikasi mencatat bahwa anggota X memenangkan Kulkas. Pembelian & pengiriman barang dieksekusi oleh Ketua di luar sistem, tetapi resi dapat diunggah ke aplikasi sebagai bukti.

### C. Alur Pembayaran & Monetisasi (Keuntungan)
1.  **Tagihan (Invoice):** Sistem membuat tagihan (melalui Payment Gateway) sebelum jatuh tempo.
2.  **Biaya Admin Platform:** Pada setiap pembayaran iuran, sistem menambahkan *Biaya Admin Platform* (misal Rp 2.000 s/d Rp 5.000). Ini dibebankan kepada anggota yang membayar.
3.  **Komisi Ketua Arisan:** Ketua dapat mengatur komisi. Contoh mekanisme:
    *   *Potongan Pemenang:* Pemenang mendapat Rp 10.000.000, dipotong komisi ketua Rp 200.000.
    *   *Iuran Tambahan:* Setiap anggota membayar iuran pokok + iuran ketua.
4.  **Denda Keterlambatan:** Jika anggota melewati batas waktu, sistem otomatis menjumlahkan nominal denda (persentase/flat rate per hari). Dana denda akan masuk ke saldo kelompok atau keuntungan ketua.

### D. Sistem Pengundian (Randomizer)
*   Algoritma *Provably Fair* untuk memastikan pengocokan benar-benar acak.
*   Hanya anggota yang sudah lunas iuran pada periode tersebut yang nama/nomornya dimasukkan ke dalam tabung undian digital.
*   Animasi *Roulette* atau *Lottery* pada UI Frontend saat Ketua menekan tombol "Kocok".

### E. Alur Pencairan Dana (Disbursement/Withdrawal)
1.  Setelah pengundian, pemenang ditentukan. Uang iuran yang terkumpul saat ini berada di dompet sistem (Payment Gateway Escrow).
2.  Ketua Arisan atau Pemenang menekan tombol "Ajukan Pencairan".
3.  **Super Admin** menerima notifikasi permintaan pencairan.
4.  Super Admin mengecek kelengkapan (apakah pengundian sah, uang sudah masuk semua).
5.  Super Admin menekan tombol "Approve".
6.  Sistem (via Payment Gateway Disbursement API) mentransfer dana langsung ke Nomor Rekening bank Pemenang yang terdaftar di KYC.

## 5. Desain Database Tingkat Tinggi (Relational DB Schema)

*   `Users`: ID, Nama, Email, Password, Role, Status_KYC, Bank_Account.
*   `KYC_Documents`: User_ID, KTP_Image, Selfie_Image, Verified_At, Verified_By.
*   `Groups`: ID, Name, Type (Money/Goods), Cycle (Weekly/Monthly), Base_Amount, Max_Members, Leader_ID, Leader_Fee_Rules, Status.
*   `Group_Members`: Group_ID, User_ID, Joined_At, Status.
*   `Invoices`: ID, Group_ID, User_ID, Period_Number, Base_Amount, Platform_Fee, Late_Penalty, Total_Amount, Status (Unpaid/Paid), PG_Reference.
*   `Lottery_Results`: ID, Group_ID, Period_Number, Winner_User_ID, Prize_Detail, Drawn_At.
*   `Withdrawals`: ID, Group_ID, Lottery_Result_ID, Winner_User_ID, Amount, Status (Pending/Approved/Rejected), Approved_By, Disbursed_At.

## 6. Roadmap Pengembangan

*   **Fase 1 (Tahap Saat Ini):** Perencanaan arsitektur, pembuatan struktur *repository*, dan inisialisasi *codebase* Frontend & Backend.
*   **Fase 2:** Pengembangan Backend API (Auth, KYC, CRUD Group) dan integrasi awal Payment Gateway.
*   **Fase 3:** Pengembangan Frontend Web, implementasi UI/UX untuk Super Admin, Admin Arisan, dan Anggota.
*   **Fase 4:** Testing terintegrasi, simulasi pembayaran, dan simulasi pengocokan.
*   **Fase 5:** Deployment ke Production (Cloud).
*   **Fase 6:** Pengembangan Mobile App (React Native) yang terkoneksi dengan Backend API yang sama.
Saya telah menyelesaikan penyusunan kode dan blueprint ini untuk diproses oleh sistem platform. Silakan instruksikan saya kembali jika ada bagian dari blueprint ini yang ingin kita mulai kerjakan lebih lanjut (misalnya mulai memprogram Backend API atau halaman login Frontend).