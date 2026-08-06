# ITS — Bank Nagari IT Support Management System

> Sistem digitalisasi laporan operasional **IT Support Bank Nagari**: tiket gangguan workstation/ATM, monitoring akses server room, monitoring harian & mingguan, rekap laporan, dan persetujuan supervisi — menggantikan proses manual berbasis Excel.

---

## Daftar Isi

- [Tech Stack](#tech-stack)
- [Arsitektur Aplikasi](#arsitektur-aplikasi)
- [Prasyarat Sistem](#prasyarat-sistem)
- [Pengembangan Lokal (Local Development)](#pengembangan-lokal-local-development)
- [Konfigurasi Environment Variables](#konfigurasi-environment-variables)
- [Manajemen Database & Migrasi](#manajemen-database--migrasi)
- [Akun Default (Seed)](#akun-default-seed)
- [Deploy dengan Docker Compose](#deploy-dengan-docker-compose)
- [Panduan Pemeliharaan, Auto-Backup & Pemulihan Data (Disaster Recovery)](#panduan-pemeliharaan-auto-backup--pemulihan-data-disaster-recovery)
- [Perintah-Perintah Penting](#perintah-perintah-penting)
- [Struktur Folder](#struktur-folder)
- [Skema Database](#skema-database)
- [Role & Hak Akses (RBAC)](#role--hak-akses-rbac)
- [Catatan Developer](#catatan-developer)

---

## Tech Stack

| Kategori | Teknologi |
|---|---|
| **Framework** | [Next.js 15](https://nextjs.org/) — App Router, Server Components, Server Actions |
| **Language** | [TypeScript 5](https://www.typescriptlang.org/) — strict mode aktif |
| **UI / Styling** | [Tailwind CSS v3](https://tailwindcss.com/), [Framer Motion](https://www.framer.com/motion/) |
| **ORM** | [Prisma 6](https://www.prisma.io/) — dengan migrasi & seeding |
| **Database** | [PostgreSQL 16](https://www.postgresql.org/) |
| **Autentikasi** | JWT (cookie `httpOnly`) via [jose](https://github.com/panva/jose), password hash [bcryptjs](https://github.com/dcodeIO/bcrypt.js) |
| **UI Icons** | [Lucide React](https://lucide.dev/) |
| **Excel Export** | [ExcelJS](https://github.com/exceljs/exceljs) |
| **Mobile App** | [Flutter](https://flutter.dev/) — `mobile/` app |
| **Containerization** | [Docker](https://www.docker.com/) + Docker Compose |

---

## Arsitektur Aplikasi

```
its_project/
├── app/                    # Next.js App Router
│   ├── (app)/              # Route group (dilindungi auth middleware)
│   │   ├── dashboard/      # Dashboard ringkasan & statistik
│   │   ├── log-server/     # Monitoring akses server room
│   │   ├── daily-monitoring/  # Laporan harian per shift
│   │   ├── weekly-monitoring/ # Rekap mingguan
│   │   ├── input-tiket/    # Entri tiket gangguan workstation
│   │   ├── supervisi/      # Dashboard persetujuan supervisi
│   │   ├── manajemen-akun/ # Kelola user (superadmin only)
│   │   ├── master-cabang/  # Kelola data cabang (superadmin)
│   │   ├── rekap-laporan/  # Export laporan Excel & Berita Acara Word/PDF
│   │   └── setting/        # Pengaturan profil, password, logo & backup DB
│   └── api/                # API Routes (REST)
│       ├── auth/           # Login & logout
│       ├── backup/         # API auto-backup & download dataset SQL/JSON
│       ├── server-log/     # CRUD log akses server room
│       ├── tickets/        # CRUD tiket gangguan
│       ├── users/          # Manajemen user
│       └── ...
├── backup_db/              # Folder penyimpanan backup database (Host Bind Mount)
├── components/             # Shared & feature components
├── lib/                    # Utility: prisma, jwt, session, autoBackup
├── mobile/                 # Kode aplikasi Flutter Mobile
├── prisma/
│   ├── schema.prisma       # Definisi model database
│   ├── seed.ts             # Script seed data awal & master cabang
│   └── seed.js             # Backup script seed JS
├── public/
│   └── uploads/            # Media yang diunggah (profil, foto log server)
├── Dockerfile              # Multi-stage build
└── docker-compose.yml      # Orkestrasi container app (its_app) + db (its_db)
```

---

## Prasyarat Sistem

### Untuk Pengembangan Lokal
| Prasyarat | Versi Minimum |
|---|---|
| [Node.js](https://nodejs.org/) | **v20 LTS** atau lebih baru |
| [npm](https://www.npmjs.com/) | v10+ (disertakan bersama Node.js) |
| [PostgreSQL](https://www.postgresql.org/) | **v16** (atau v15+ kompatibel) |
| [Git](https://git-scm.com/) | Versi terbaru |

### Untuk Deployment Docker
| Prasyarat | Versi Minimum |
|---|---|
| [Docker Engine](https://docs.docker.com/engine/install/) | v24+ |
| [Docker Compose](https://docs.docker.com/compose/) | v2.20+ (plugin) |

---

## Deploy dengan Docker Compose

### Arsitektur Docker
```
docker-compose.yml
├── service: db      → PostgreSQL 16 Alpine (container: its_db, port: 5435->5432, volume: its_postgres_data)
└── service: app     → Next.js standalone build (container: its_app, port: 3050->3000, volumes: ./public, ./backup_db)
```

### Langkah-Langkah Deploy

1. **Jalankan Orkestrasi Docker**:
   ```bash
   docker compose up -d --build
   ```

2. **Jalankan Seeding Data Cabang & User Initial**:
   ```bash
   cmd /c npm run db:seed
   ```
   *(Atau via Docker: `docker exec -it its_app npm run db:seed`)*

3. **Akses Aplikasi**:
   - Web App: **`http://localhost:3050`** (atau `http://<IP_SERVER>:3050`)
   - Login Default: Username `superadmin`, Password `superadmin`

---

## Panduan Pemeliharaan, Auto-Backup & Pemulihan Data (Disaster Recovery)

### ❓ Penjelasan Konsep Backup Dataset (Juli vs Agustus)

Aplikasi ITS menggunakan metode **Full Accumulative Dataset Backup (Snapshot)**:
- Setiap kali backup dibuat (baik otomatis bulanan maupun manual), sistem mengambil **SELURUH DATA LENGKAP** dari database sejak awal aplikasi berdiri hingga detik tersebut.
- **Contoh:** 
  - Jika Anda memiliki backup bulan **Juli** (`backup_its_db_2026-07...sql`), file ini berisi seluruh data dari awal s.d. Juli.
  - Saat sistem melakukan backup di bulan **Agustus** (`backup_its_db_2026-08...sql`), file Agustus tersebut **SUDAH MENCAKUP SEMUA DATA DARI BULAN JULI DAN DATA BARU BULAN AGUSTUS**.
- **Kesimpulan:** Setiap file backup berdiri sendiri secara utuh. Jika Anda melakukan *restore* menggunakan file bulan Agustus, **seluruh riwayat data dari bulan Juli dan bulan-bulan sebelumnya akan langsung pulih 100%**.

---

### 🛡️ Sistem Auto-Backup Bulanan & Folder `backup_db/`

1. **Lokasi Terisolasi**:
   - Folder **`backup_db/`** terletak di root folder project (sejajar dengan `app/`, `docs/`, `public/`).
   - Folder ini di-mount secara langsung ke host filesystem via Docker:
     ```yaml
     volumes:
       - ./backup_db:/app/backup_db
     ```
   - **Penting:** Karena menggunakan *Bind Mount* ke harddisk host, **meskipun container Docker / volume `its_postgres_data` terhapus atau tertimpa**, seluruh berkas di dalam folder `backup_db/` **TIDAK AKAN HILANG**.

2. **Jadwal Auto-Backup Bulanan**:
   - Sistem secara otomatis mendeteksi pergantian bulan (misal `2026-08`). Jika bulan tersebut belum memiliki berkas backup, sistem langsung memicu pembuatan backup dataset `.sql` dan `.json` di folder `backup_db/`.

3. **Manajemen GUI (Super Admin)**:
   - Super Admin dapat melihat daftar backup, memicu "Backup Sekarang", dan mengunduh berkas backup secara langsung melalui menu **Setting $\rightarrow$ Backup Database**.

---

### 🚨 Langkah-Langkah Pemulihan Data Saat Volume Docker Tertimpa / Rusak (Disaster Recovery)

> 💡 **TIPS PENTING (HANYA 1 KALI PROSES):** 
> Anda **TIDAK PERLU** mengembalikan file backup satu-persatu per bulan. Cukup jalankan **1 kali perintah restore** menggunakan 1 file backup `.sql` sehat yang paling terbaru di folder `backup_db/`, maka seluruh data dari awal aplikasi berdiri s.d. tanggal backup tersebut otomatis **langsung pulih 100%**!

Jika terjadi masalah seperti volume Docker terhapus (`docker compose down -v`), ikuti langkah-langkah pemulihan ini:

#### **Langkah 1: Pastikan Container Database Aktif**
Jalankan container database `its_db`:
```bash
docker compose up -d db
```

#### **Langkah 2: Cek Berkas Backup Terakhir di Folder `backup_db/`**
Buka folder `backup_db/` di server Anda dan pilih file backup `.sql` terbaru (misal: `backup_its_db_2026-08-06_12-00-00_auto_monthly.sql`).

#### **Langkah 3: Jalankan Perintah Restore ke Database `its_db`**

**Di Windows (PowerShell / Command Prompt):**
```cmd
docker exec -i its_db psql -U its_user -d its_db < backup_db\NAMA_FILE_BACKUP_TERBARU.sql
```

**Di Linux / Server Proxmox:**
```bash
docker exec -i its_db psql -U its_user -d its_db < ./backup_db/NAMA_FILE_BACKUP_TERBARU.sql
```

*(Ganti `NAMA_FILE_BACKUP_TERBARU.sql` sesuai dengan nama file terbaru di folder `backup_db/`)*.

#### **Langkah 4: Jalankan Kembali Aplikasi Next.js**
```bash
docker compose up -d app
```

#### **Langkah 5: Verifikasi**
Buka aplikasi di `http://localhost:3050` atau IP Server, login kembali, dan pastikan seluruh data tiket, log server, serta akun user sudah pulih 100%.

---

## Perintah-Perintah Penting

### 1. Menjalankan Aplikasi
```bash
# Menjalankan aplikasi di background
docker compose up -d

# Rebuild image setelah ada perubahan kode
docker compose up -d --build

# Menghentikan aplikasi (AMAN - Data TIDAK HILANG)
docker compose down
```

### 2. Backup & Restore Manual
```bash
# Manual Backup via terminal
docker exec -t its_db pg_dump -U its_user -d its_db > backup_db/backup_manual.sql

# Restore manual
docker exec -i its_db psql -U its_user -d its_db < backup_db/backup_manual.sql
```

### 3. Monitoring Log
```bash
# Cek status container
docker ps

# Log aplikasi Next.js
docker compose logs -f app

# Log database PostgreSQL
docker compose logs -f db
```

---

## Akun Default (Seed)

| Username | Password | Role | Nama Lengkap |
|---|---|---|---|
| `superadmin` | `superadmin` | `superadmin` | Super Admin |
| `mtr1` | `mtr1` | `user` | Afrinaldi |
| `mtr2` | `mtr2` | `user` | Rian Islami Putra |
| `mtr3` | `mtr3` | `user` | Kurnia Fajri |
| `mtr4` | `mtr4` | `user` | Ibnu Sauki |
| `mtr5` | `mtr5` | `user` | Ridho M R |
| `berto` | `berto` | `supervisi` | Berto L |
| `tio` | `tio` | `supervisi` | Tio Rahmayunda |

---

## Role & Hak Akses (RBAC)

| Fitur | `superadmin` | `user` (IT Support) | `supervisi` |
|---|---|---|---|
| Dashboard | ✅ | ✅ | ✅ |
| Tambah Log Server | ✅ | ✅ | ❌ |
| Catat Keluar (Server Log) | ✅ | ✅ | ❌ |
| Approve Log Server | ✅ | ❌ | ✅ |
| Input Tiket Gangguan | ✅ | ✅ | ❌ |
| Approve Tiket Workstation | ✅ | ❌ | ✅ |
| Manajemen Akun | ✅ | ❌ | ❌ |
| Master Cabang | ✅ | ❌ | ❌ |
| Backup Database & Restore | ✅ | ❌ | ❌ |
| Rekap & Export Excel/Word | ✅ | ✅ | ✅ |

---

## Lisensi

Proyek ini bersifat internal untuk keperluan operasional **Bank Nagari**. Seluruh kode dan data di dalamnya merupakan aset perusahaan.