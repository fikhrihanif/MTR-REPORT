# Rangkuman & Panduan Presentasi System Project: MTR Report Bank Nagari

Dokumen ini berisi rangkuman teknis dan alur kerja aplikasi **MTR Report Bank Nagari** untuk persiapannya dalam presentasi. Sistem ini dibangun menggunakan arsitektur **Multi-Platform** yang menggabungkan framework **Node.js (Next.js App Router)** sebagai backend server & platform web utama, serta **Flutter / FlutterFlow** sebagai aplikasi mobile petugas di lapangan.

---

## DOKUMEN KESIMPULAN 1: FRAMEWORK & EKOSISTEM NODE.JS (NEXT.JS APP ROUTER & PRISMA)

### 1. Deskripsi Framework & Teknologi Pendukung (Ecosystem)
Di bagian Web & Backend Server, teknologi yang digunakan mencakup:
*   **Next.js 15 (App Router)**: Framework React full-stack yang mengelola rendering antarmuka (Client & Server Components), sistem navigasi file-based routing di [`app/(app)`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/app/(app)), serta penanganan REST API Serverless Handlers di [`app/api`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/app/api).
*   **React 19 & TypeScript**: Menjamin antarmuka UI yang reaktif, modular, dan type-safe untuk meminimalisir error runtime.
*   **Prisma ORM & PostgreSQL**: Berfungsi sebagai Object-Relational Mapping (ORM) yang memetakan struktur basis data relasional di [`prisma/schema.prisma`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/prisma/schema.prisma) untuk entitas `User`, `Ticket`, `TicketActivity`, `ServerAccessLog`, dan `WorkstationMaster`.
*   **Jose & bcryptjs (JWT Authentication)**: Menangani enkripsi kata sandi dan manajemen sesi pengguna berbasis *HTTP-only Cookie* (`session_cookie`) melalui middleware [`middleware.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/middleware.ts) dan pustaka [`lib/jwt.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/jwt.ts).
*   **Tailwind CSS & Framer Motion**: Pustaka styling visual responsif dengan estetika modern, dipadukan dengan animasi mikro interaktif untuk meningkatkan pengalaman pengguna.
*   **ExcelJS & Archiver**: Fitur khusus untuk mengekspor data rekap menjadi berkas spreadsheet `.xlsx` sesuai format standar laporan bank ([`lib/workstationReportExcel.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/workstationReportExcel.ts)) dan mengemasnya dalam format berkas `.zip`.
*   **Tesseract.js**: Server OCR Engine untuk pemindaian gambar otomatis guna mengekstraksi teks dokumen/nomor seri secara akurat pada API [`app/api/ocr/route.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/app/api/ocr/route.ts).

---

### 2. Struktur Komponen UI & Kode Web (Node.js Workspace)
Sistem web disusun dengan pemisahan tanggung jawab (*separation of concerns*) yang jelas:
*   **Komponen Halaman UI (`components/`)**:
    *   [`InputTiketClient.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/input-tiket/InputTiketClient.tsx): Formulir interaktif pembukaan tiket gangguan workstation baru.
    *   [`SupervisiClient.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/supervisi/SupervisiClient.tsx): Halaman khusus Role Supervisi untuk menyetujui (*approve*) tiket yang sudah diselesaikan.
    *   [`RekapLaporanClient.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/rekap/RekapLaporanClient.tsx): Panel filter dan unduh rekap laporan Excel / ZIP per rentang tanggal & cabang.
    *   [`LogServerClient.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/log-server/LogServerClient.tsx): Pencatatan dan approval akses fisik ke Server Room.
    *   [`AlertDock.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/dashboard/AlertDock.tsx): Dock notifikasi real-time pada dashboard untuk memantau status tiket pending & belum disetujui.
*   **Business Logic & Query Layer (`lib/`)**:
    *   [`lib/ticketQueries.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/ticketQueries.ts): Fungsi query database Prisma untuk menyaring (*filter*), mencari, dan mengurutkan tiket.
    *   [`lib/noTiket.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/noTiket.ts): Generator otomatis nomor tiket unik (Format: `WS-YYYY-NNNNN`).
    *   [`lib/rbac.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/rbac.ts): Pengaturan Hak Akses (Role-Based Access Control) antara `superadmin`, `user` (petugas), dan `supervisi`.

---

### 3. Alur Manajemen & Operasional Tiket pada Node.js (Ticket Workflow)
Berikut adalah alur perjalanan tiket dari awal pembuatan hingga ekspor laporan:

```
[Form Input Tiket] -> [POST /api/tickets] -> [Database Prisma Transaction] 
        |
        v
[Daftar Tiket Process] -> [Update Aktivitas & Vendor] -> [POST /tickets/[id]/close]
        |
        v
[Supervisi Review] -> [POST /tickets/[id]/supervisi] -> [Status Approved]
        |
        v
[Rekap Laporan] -> [ExcelJS Generation] -> [Download .xlsx / .zip]
```

1. **Tahap Pembukaan Tiket (Ticket Creation)**:
   * Petugas mengisi data gangguan pada komponen [`InputTiketClient.tsx`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/components/input-tiket/InputTiketClient.tsx) (Pilihan Cabang, No Surat, Merek Komputer, SN, Kerusakan, Contact Person, Kegiatan Awal).
   * Data dikirim melalui permintaan `POST` ke API Endpoint [`app/api/tickets/route.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/app/api/tickets/route.ts).
   * Backend menjalankan fungsi `generateUniqueNoTiket()` dan mengeksekusi `prisma.$transaction()` untuk menyimpan record `Ticket` (status: `proses`, supervisi: `belum`) serta membuat riwayat pertama pada `TicketActivity`.

2. **Tahap Penanganan & Tindak Lanjut (Ticket Update & Activities)**:
   * Petugas/Teknisi dapat menambah catatan aktivitas harian via `POST /api/tickets/[id]/activity`.
   * Jika komputer dikirim ke vendor luar, data perbaikan diperbarui via `PATCH /api/tickets/[id]` (mencakup data vendor, tanggal kirim, dan tanggal selesai vendor).

3. **Tahap Penyelesaian Tiket (Closing Ticket)**:
   * Setelah perangkat selesai diperbaiki, petugas menutup tiket via `POST /api/tickets/[id]/close`.
   * Server memperbarui `status` menjadi `selesai` dan mengisi stempel waktu `waktuSelesai`.

4. **Tahap Approval Supervisi (Supervision Approval)**:
   * Pengguna dengan role **Supervisi** membuka halaman `SupervisiClient.tsx`.
   * Supervisi meninjau detail penanganan lalu menekan tombol Approve via `POST /api/tickets/[id]/supervisi`.
   * Status supervisi berubah menjadi `approved` dan secara otomatis mengaitkan tanda tangan digital supervisi untuk validasi laporan formal.

5. **Tahap Ekspor & Rekap Laporan (Report Export)**:
   * Komponen `RekapLaporanClient.tsx` memanggil endpoint `/api/rekap/excel` atau `/api/reports/workstation/zip`.
   * Modul [`lib/workstationReportExcel.ts`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/lib/workstationReportExcel.ts) menyusun berkas Excel dengan tata letak Form OPS-001 Bank Nagari secara presisi, lengkap dengan logo bank, header resmi, dan blok tanda tangan digital.

---

## DOKUMEN KESIMPULAN 2: FRAMEWORK & EKOSISTEM FLUTTER / FLUTTERFLOW (MOBILE APP)

### 1. Deskripsi Framework & Teknologi Mobile (Flutter Environment)
Aplikasi mobile pada direktori [`mobile/`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/mobile) dikembangkan menggunakan framework Flutter / FlutterFlow untuk memfasilitasi kebutuhan mobilitas teknisi dan petugas di lapangan:
*   **Flutter Framework (Language: Dart)**: Framework cross-platform berbasis Dart yang memungkinkan aplikasi berjalan lancar di perangkat Android maupun iOS.
*   **Dynamic Base URL Configuration (`setCustomServerIp`)**: Fitur fleksibel di [`mobile/lib/api/api_service.dart`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/mobile/lib/api/api_service.dart) yang memungkinkan aplikasi berpindah antara server produksi Vercel (`https://project-fq.vercel.app/api`) atau IP Server Lokal secara dinamis tanpa perlu melakukan *rebuild* ulang aplikasi.
*   **Flutter Secure Storage (`flutter_secure_storage`)**: Menyimpan cookie sesi (`session_cookie`), token autentikasi, serta cache profil pengguna di dalam penyimpanan terenkripsi perangkat HP.
*   **HTTP Client Integration (`package:http`)**: Mengelola komunikasi jaringan REST API secara asynchronous, dengan otomatis menyisipkan header `Cookie` pada setiap permintaan ke backend Node.js.

---

### 2. Arsitektur Kode Integration & Service Mobile
Struktur komponen aplikasi mobile difokuskan pada sinkronisasi data dengan backend secara *real-time*:
*   [`mobile/lib/api/api_service.dart`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/mobile/lib/api/api_service.dart): Merupakan pusat pengendali API (*API Singleton*) yang menghubungkan seluruh halaman FlutterFlow ke backend Node.js.
*   [`mobile/lib/main.dart`](file:///d:/Pikkk/Kuliah/SEM%206/Magang/Nagari/Project%20-%20Copy/mobile/lib/main.dart): Menangani inisialisasi aplikasi, tema visual, serta manajemen rute (*routing*).

---

### 3. Alur Kerja & Fitur Utama Aplikasi Mobile (Mobile Workflow)
Aplikasi mobile Flutter menjalankan alur kerja berikut:

```
[Mobile Login] -> [Simpan Session Cookie di Secure Storage] 
       |
       +---> [Fitur Tiket Workstation] -> (Create, List, Detail, Close, Approve)
       |
       +---> [Log Server Room] -> (Check-in Masuk, Check-out Keluar, Approval)
       |
       +---> [Scan AI OCR Mobile] -> (Kirim Base64 Foto -> Extract Teks Tesseract.js)
```

1. **Autentikasi & Sesi Pengguna (Session Persistence)**:
   * Pengguna melakukan login via `ApiService.login()`.
   * Aplikasi menerima cookie sesi dari backend Node.js dan menyimpannya di `FlutterSecureStorage`.
   * Dilengkapi dengan fitur pemulihan sesi otomatis `checkOrRestoreSession()` dengan batas toleransi non-aktif (inactivity timeout) selama 30 menit demi keamanan data.

2. **Manajemen Tiket dari HP (Mobile Ticket Management)**:
   * **Buka Tiket Baru (`createTicket`)**: Petugas dapat membuat tiket gangguan langsung saat berada di lokasi kantor cabang.
   * **Monitoring & Filter (`getTickets`)**: Menampilkan daftar tiket yang dikelompokkan berdasarkan status (`proses` atau `selesai`) serta fitur pencarian cepat.
   * **Penutupan & Approval Tiket (`closeTicket` / `approveTicket`)**: Memungkinkan petugas menutup tiket atau supervisi melakukan approval langsung dari layar ponsel.

3. **Pencatatan Tamu Ruang Server (Server Access Log)**:
   * Petugas mencatat pengunjung fisik yang masuk ke ruang server Bank Nagari (`createServerLog`).
   * Mengatur stempel waktu keluar (*check-out*) menggunakan `recordExit()`.
   * Supervisi dapat menyetujui log kunjungan secara langsung melalui tombol `approveServerLog()`.

4. **Integrasi Pemindaian Foto AI OCR (`performServerOcr`)**:
   * Petugas dapat mengambil foto dokumen/surat atau nomor seri perangkat menggunakan kamera HP.
   * Gambar dikonversi menjadi string *Base64* dan dikirim ke endpoint `/api/ocr` backend Node.js.
   * Hasil ekstraksi teks OCR dikembalikan ke formulir aplikasi mobile secara otomatis, mempercepat pengisian data tanpa perlu mengetik manual.

---

## RINGKASAN POIN UTAMA UNTUK SLIDE PRESENTASI

1. **Kekuatan Arsitektur Dual Framework**:
   * **Node.js (Next.js)** menyediakan performa web dashboard yang cepat, sistem laporan Excel profesional, dan backend API yang tangguh dengan PostgreSQL & Prisma ORM.
   * **Flutter / FlutterFlow** menghadirkan pengalaman aplikasi mobile native yang responsif di lapangan dengan keamanan berbasis Secure Storage dan kemampuan AI OCR.

2. **Keunggulan Solusi Terintegrasi**:
   * Digitalisasi total laporan operasional Bank Nagari yang sebelumnya manual di Excel.
   * Audit trail terstruktur (timestamp otomatis per aktivitas).
   * Fitur approval cepat lintas platform (Web & Mobile) untuk supervisi.
   * Hasil ekspor laporan Excel presisi yang identik dengan format resmi Form OPS-001 Bank Nagari.
