# AGENTS - Panduan Peran dan Kolaborasi

## 1. Tujuan Dokumen
Dokumen ini mendefinisikan peran tim, alur kerja, dan cara kolaborasi antara agen manusia, AI, serta sistem untuk mengembangkan Aplikasi Arisan Digital.

## 2. Peran Utama
### 2.1 Product Owner / Business Owner
* Menetapkan visi produk, roadmap, dan prioritas fitur.
* Mengelola requirements, acceptance criteria, dan feedback.
* Menyelaraskan fitur dengan kebutuhan pasar dan pengguna.

### 2.2 Project Manager / Scrum Master
* Mengelola backlog, sprint, dan pengiriman tugas.
* Mengawasi timeline, risiko, dan dependensi.
* Menjaga komunikasi antar tim.

### 2.3 Desainer UI/UX
* Merancang alur pengguna, wireframe, dan antarmuka.
* Menentukan pola navigasi, responsivitas, dan branding.
* Membuat spesifikasi desain untuk pengembang.

### 2.4 Pengembang Frontend
* Implementasi antarmuka web dengan Next.js dan TailwindCSS.
* Mengintegrasikan UI dengan backend API.
* Menjaga aksesibilitas, performa, dan responsivitas.

### 2.5 Pengembang Backend
* Membangun API dan logika bisnis dengan Node.js / Express / NestJS.
* Mendesain database dan integrasi payment gateway.
* Menangani autentikasi, otorisasi, dan keamanan.

### 2.6 DevOps / Infrastruktur
* Merancang pipeline CI/CD dan deployment.
* Membangun environment staging/production.
* Mengelola database, storage, monitoring, dan backup.

### 2.7 QA / Pengujian
* Menyusun strategi pengujian dan test plan.
* Menjalankan unit test, integration test, E2E test, dan security test.
* Memastikan kualitas setiap release.

## 3. Kolaborasi Agen AI
* AI dapat menghasilkan dokumen perencanaan, kode awal, dan test cases.
* Gunakan AI sebagai pendukung perancangan dan review, bukan pengganti validasi manusia.
* Selalu verifikasi output AI secara teknis dan sesuaikan dengan konteks bisnis.

## 4. Alur Kerja
1. Product Owner menentukan fitur prioritas.
2. Desainer membuat mockup dan flow.
3. Backend dan frontend menyusun spesifikasi API & contract.
4. QA menyiapkan test cases berdasarkan PRD.
5. DevOps menyiapkan lingkungan staging.
6. Iterasi dikembangkan, ditinjau, dan diuji.

## 5. Dokumentasi dan Komunikasi
* Gunakan dokumen yang terpusat di repo: PRD, ARCHITECTURE, DESIGN, SECURITY, TESTING, DEPLOYMENT.
* Setiap perubahan besar harus dicatat di dokumentasi.
* Komunikasi via issue tracker / task board untuk setiap pekerjaan.

## 6. Standar Kode dan Review
* Review kode menggunakan PR yang jelas.
* Setiap PR harus menyertakan deskripsi tujuan dan test yang dijalankan.
* Terapkan linting dan formatting konsisten.

## 7. Notes Khusus untuk Agen
* Fokus pada nilai pengguna dan keamanan saat merencanakan.
* Bagi tugas besar menjadi subtask yang jelas.
* Prioritaskan fitur end-to-end yang menghasilkan nilai nyata terlebih dahulu.
