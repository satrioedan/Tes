# 🏗️ Arsip Sipil — Professional Civil Engineering Calculator

<div align="center">

![Arsip Sipil](https://img.shields.io/badge/Arsip%20Sipil-v1.0.0-4361ee?style=for-the-badge&logo=google&logoColor=white)
![Platform](https://img.shields.io/badge/Platform-Google%20Apps%20Script-e94560?style=for-the-badge)
![PWA](https://img.shields.io/badge/PWA-Ready-2ec4b6?style=for-the-badge)
![Dark Mode](https://img.shields.io/badge/Theme-Dark%20Mode-0f0f23?style=for-the-badge)

**Aplikasi kalkulator sipil profesional berbasis PWA dengan backend Google Apps Script dan database Google Spreadsheet.**

</div>

---

## 📋 Daftar Isi

1. [Fitur Lengkap](#-fitur-lengkap)
2. [Arsitektur Sistem](#-arsitektur-sistem)
3. [Struktur File Proyek](#-struktur-file-proyek)
4. [Prasyarat](#-prasyarat)
5. [Tutorial Instalasi Step-by-Step](#-tutorial-instalasi-step-by-step)
   - [Langkah 1: Siapkan Google Spreadsheet](#langkah-1-siapkan-google-spreadsheet)
   - [Langkah 2: Buat Google Apps Script Project](#langkah-2-buat-google-apps-script-project)
   - [Langkah 3: Upload Semua File](#langkah-3-upload-semua-file)
   - [Langkah 4: Konfigurasi Spreadsheet ID](#langkah-4-konfigurasi-spreadsheet-id)
   - [Langkah 5: Inisialisasi Database](#langkah-5-inisialisasi-database)
   - [Langkah 6: Deploy sebagai Web App](#langkah-6-deploy-sebagai-web-app)
   - [Langkah 7: Install sebagai PWA](#langkah-7-install-sebagai-pwa)
6. [Panduan Penggunaan Kalkulator](#-panduan-penggunaan-kalkulator)
7. [Rumus & Referensi Teknik Sipil](#-rumus--referensi-teknik-sipil)
8. [Manajemen User & Role](#-manajemen-user--role)
9. [Troubleshooting](#-troubleshooting)
10. [FAQ](#-faq)

---

## ✨ Fitur Lengkap

### 🔢 Kalkulator Sipil (9 Modul)
| No | Kalkulator | Fitur Utama |
|----|-----------|-------------|
| 1 | **Begel / Sengkang** | Hitung panjang begel, jumlah per batang besi, total batang, berat total |
| 2 | **Tulangan Kolom** | Dropdown pilihan ø8–22mm, hitung kebutuhan besi utama + overlap |
| 3 | **Volume Beton** | Kolom/Balok/Plat, otomatis hitung semen, pasir, kerikil, air |
| 4 | **Bekisting** | Kolom (4 sisi) & Balok (3 sisi), input sisi manual, kebutuhan triplek & kaso |
| 5 | **Batu Bata** | Pasangan ½ & 1 bata, dikurangi lubang pintu/jendela, kebutuhan mortar |
| 6 | **Kebutuhan Cat** | Hitung liter cat + kemasan, plamir/primer, daya sebar per jenis |
| 7 | **Pondasi** | Batu kali/tapak/sumuran, volume trapesium, material & volume galian |
| 8 | **Baja Ringan** | Kuda-kuda, reng, murplat, bracing berdasarkan dimensi & sudut atap |
| 9 | **Genteng** | Tanah liat/beton/metal (spandek), hitung biji/lembar + nok/wuwung |

### 🏢 Fitur Manajemen
- ✅ **Sistem Login & Registrasi** — Token-based auth, SHA-256 hashing
- ✅ **Multi-User RBAC** — Role Admin & User dengan akses berbeda
- ✅ **Manajemen Proyek** — Buat, pilih, dan hapus proyek per sesi
- ✅ **Inventori Material** — Stok dengan kategori, satuan, dan harga
- ✅ **Laporan Harian/Mingguan/Bulanan** — Ringkasan aktivitas perhitungan
- ✅ **Audit Log** — Semua aksi tercatat otomatis
- ✅ **Dashboard** — Statistik real-time dengan animated counter

### 🎨 UI/UX
- ✅ **Dark Mode Mewah** — Warna `#0f0f23`, `#1a1a2e`, aksen `#e94560` & `#4361ee`
- ✅ **Fully Responsive** — Mobile, tablet, dan desktop
- ✅ **PWA Support** — Install ke home screen, offline cache
- ✅ **Toast Notifications** — 4 jenis: success, error, warning, info
- ✅ **Loading Overlay** — Animasi spinner saat request API
- ✅ **Animated Counter** — Dashboard stats dengan animasi count-up

---

## 🏗️ Arsitektur Sistem

```
┌─────────────────────────────────────────────────────────┐
│                    BROWSER / HP                          │
│  ┌───────────────────────────────────────────────────┐  │
│  │  PWA (Progressive Web App)                        │  │
│  │  • index.html  — Shell & Modals                   │  │
│  │  • style.html  — CSS Dark Mode 2000+ baris        │  │
│  │  • app.html    — JavaScript 1500+ baris           │  │
│  │  • sw.js       — Service Worker (Offline)         │  │
│  │  • manifest.json — PWA Config                     │  │
│  └──────────────────────┬────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────┘
                          │ HTTPS POST (JSON)
                          ▼
┌─────────────────────────────────────────────────────────┐
│          GOOGLE APPS SCRIPT (doGet / doPost)             │
│  ┌───────────────────────────────────────────────────┐  │
│  │  Code.gs                                          │  │
│  │  • Auth Service        (login/register/token)     │  │
│  │  • Calculator Engine   (9 modul sipil)            │  │
│  │  • Project Manager     (CRUD proyek)              │  │
│  │  • Report Service      (Harian/Mingguan/Bulanan)  │  │
│  │  • User Manager        (Admin RBAC)               │  │
│  │  • Inventory Service   (stok material)            │  │
│  │  • Audit Logger        (semua aksi tercatat)      │  │
│  └──────────────────────┬────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────┘
                          │ SpreadsheetApp API
                          ▼
┌─────────────────────────────────────────────────────────┐
│              GOOGLE SPREADSHEET (Database)               │
│  ┌──────────┐ ┌──────────┐ ┌─────────────┐             │
│  │  Users   │ │ Sessions │ │  Projects   │             │
│  └──────────┘ └──────────┘ └─────────────┘             │
│  ┌──────────────┐ ┌───────────┐ ┌──────────┐           │
│  │ Calculations │ │ Inventory │ │  Reports │           │
│  └──────────────┘ └───────────┘ └──────────┘           │
│  ┌───────────┐                                          │
│  │ AuditLog  │                                          │
│  └───────────┘                                          │
└─────────────────────────────────────────────────────────┘
```

---

## 📁 Struktur File Proyek

```
arsip-sipil/
│
├── Code.gs              ← Backend utama (GAS)
├── InitSpreadsheet.gs   ← Script inisialisasi database
│
├── index.html           ← Frontend shell (HTML5)
├── style.html           ← CSS dark mode (di-include GAS)
├── app.html             ← JavaScript utama (di-include GAS)
│
├── manifest.json        ← PWA Web App Manifest
├── sw.js                ← Service Worker (offline support)
│
└── README.md            ← Dokumentasi ini
```

> **Catatan:** Di Google Apps Script, semua file `.html` dirender sisi server menggunakan `HtmlService`. File `style.html` dan `app.html` di-include ke dalam `index.html` menggunakan tag `<?!= include('style'); ?>`.

---

## ✅ Prasyarat

Sebelum mulai, pastikan Anda memiliki:

- [x] Akun Google (Gmail)
- [x] Akses ke [Google Drive](https://drive.google.com)
- [x] Browser modern (Chrome, Edge, Firefox, Safari)
- [x] Koneksi internet untuk setup awal

Tidak diperlukan hosting, server, atau instalasi software apapun!

---

## 🚀 Tutorial Instalasi Step-by-Step

### Langkah 1: Siapkan Google Spreadsheet

1. Buka [Google Drive](https://drive.google.com) → klik **+ Baru** → pilih **Google Spreadsheet**

2. Beri nama spreadsheet: `Arsip Sipil Database`

3. **Salin Spreadsheet ID** dari URL:
   ```
   https://docs.google.com/spreadsheets/d/SPREADSHEET_ID_ADA_DI_SINI/edit
                                          ↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑↑
                                          Salin bagian ini!
   ```
   Contoh ID: `1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms`

4. **Simpan ID ini** — akan digunakan di Langkah 4.

---

### Langkah 2: Buat Google Apps Script Project

**Cara A — Langsung dari Spreadsheet (Direkomendasikan):**

1. Di Spreadsheet yang baru dibuat, klik menu **Ekstensi** → **Apps Script**
2. Project GAS otomatis terhubung ke spreadsheet tersebut
3. Beri nama project: `Arsip Sipil`

**Cara B — Dari Google Drive:**

1. Buka [script.google.com](https://script.google.com)
2. Klik **+ Proyek baru**
3. Beri nama project: `Arsip Sipil`

---

### Langkah 3: Upload Semua File

Di Google Apps Script Editor, buat file-file berikut:

#### 3a. File `Code.gs` (sudah ada secara default)
1. Klik file `Code.gs` di panel kiri
2. **Hapus semua isi** yang ada
3. **Copy-paste** seluruh isi file `Code.gs` dari repository ini
4. Tekan **Ctrl+S** untuk menyimpan

#### 3b. Buat file `InitSpreadsheet.gs`
1. Klik ikon **+** di samping "File" di panel kiri
2. Pilih **Script**
3. Beri nama: `InitSpreadsheet`
4. **Copy-paste** seluruh isi file `InitSpreadsheet.gs`
5. Tekan **Ctrl+S**

#### 3c. Buat file `index.html`
1. Klik ikon **+** → pilih **HTML**
2. Beri nama: `index`
3. **Hapus isi default** dan **copy-paste** isi `index.html`
4. Tekan **Ctrl+S**

#### 3d. Buat file `style.html`
1. Klik ikon **+** → pilih **HTML**
2. Beri nama: `style`
3. **Copy-paste** isi `style.html`
4. Tekan **Ctrl+S**

#### 3e. Buat file `app.html`
1. Klik ikon **+** → pilih **HTML**
2. Beri nama: `app`
3. **Copy-paste** isi `app.html`
4. Tekan **Ctrl+S**

**Struktur file di GAS Editor harus terlihat seperti ini:**
```
📁 File
 ├── Code.gs
 ├── InitSpreadsheet.gs
 ├── index.html
 ├── style.html
 └── app.html
```

---

### Langkah 4: Konfigurasi Spreadsheet ID

1. Buka file **`Code.gs`**

2. Temukan baris berikut di bagian atas (sekitar baris 10):
   ```javascript
   const CONFIG = {
     SPREADSHEET_ID: 'GANTI_DENGAN_SPREADSHEET_ID_ANDA',
   ```

3. Ganti `GANTI_DENGAN_SPREADSHEET_ID_ANDA` dengan ID spreadsheet Anda dari Langkah 1:
   ```javascript
   const CONFIG = {
     SPREADSHEET_ID: '1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms',
   ```

4. Tekan **Ctrl+S** untuk menyimpan.

---

### Langkah 5: Inisialisasi Database

Langkah ini akan membuat semua sheet dan header di Spreadsheet Anda secara otomatis.

1. Di GAS Editor, pastikan file **`InitSpreadsheet.gs`** terbuka

2. Di dropdown fungsi (kotak bertuliskan nama fungsi), pilih:
   ```
   initializeSpreadsheet
   ```

3. Klik tombol **▶ Jalankan**

4. **Izinkan akses** saat popup permission muncul:
   - Klik **Tinjau izin**
   - Pilih akun Google Anda
   - Klik **Lanjutan** → **Buka Arsip Sipil (tidak aman)**
   - Klik **Izinkan**

   > ⚠️ Pesan "tidak aman" muncul karena app belum diverifikasi Google. Ini normal untuk project pribadi.

5. Tunggu hingga selesai. Di panel **Execution Log** bawah akan terlihat:
   ```
   🚀 Memulai inisialisasi Arsip Sipil Spreadsheet...
   📄 Sheet baru dibuat: Users
   📄 Sheet baru dibuat: Sessions
   ...
   ✅ Inisialisasi selesai! Spreadsheet siap digunakan.
   ```

6. **Verifikasi:** Buka Spreadsheet Anda — harus ada 7 sheet:
   `Users | Sessions | Projects | Calculations | Inventory | Reports | AuditLog`

---

### Langkah 6: Deploy sebagai Web App

1. Di GAS Editor, klik tombol **Deploy** (pojok kanan atas) → pilih **Deploy baru**

2. Konfigurasi deployment:
   ```
   Pilih jenis  : Web App
   Deskripsi    : Arsip Sipil v1.0
   Jalankan sbg : Saya (your@gmail.com)
   Siapa yang punya akses : Semua orang
   ```

   > **Penting:** Pilih **"Semua orang"** agar aplikasi bisa diakses tanpa login Google.

3. Klik **Deploy**

4. **Salin URL Web App** yang muncul:
   ```
   https://script.google.com/macros/s/AKfycb.../exec
   ```
   Ini adalah URL aplikasi Arsip Sipil Anda! 🎉

5. **Buka URL tersebut** di browser — aplikasi akan tampil.

> **Untuk update kode selanjutnya:**
> Klik **Deploy** → **Kelola deployment** → Edit (ikon pensil) → Versi: **"Versi baru"** → **Deploy**

---

### Langkah 7: Install sebagai PWA

#### Di Android (Chrome):
1. Buka URL Web App di Chrome
2. Tunggu beberapa detik hingga muncul banner **"Tambahkan ke layar utama"**
3. Jika tidak muncul otomatis: klik menu **⋮** → **Tambahkan ke layar utama**
4. Konfirmasi → aplikasi terinstall seperti app native!

#### Di iPhone/iPad (Safari):
1. Buka URL Web App di Safari
2. Ketuk ikon **Share** (kotak dengan panah ke atas)
3. Scroll ke bawah → ketuk **"Tambahkan ke Layar Utama"**
4. Beri nama: `Arsip Sipil` → ketuk **Tambahkan**

#### Di Desktop (Chrome/Edge):
1. Buka URL Web App
2. Klik ikon **install** (⊕) di address bar kanan
3. Klik **Install**
4. Aplikasi terbuka di window terpisah tanpa browser chrome!

---

## 📐 Panduan Penggunaan Kalkulator

### 🔧 Kalkulator Begel (Sengkang)

**Contoh kasus:** Begel ukuran 25×50 cm, besi ø10mm, jarak 15cm, kolom tinggi 3m

| Input | Nilai |
|-------|-------|
| Panjang penampang | `25` cm |
| Lebar penampang | `50` cm |
| Diameter besi | `10` mm |
| Jarak antar begel | `15` cm |
| Tinggi kolom | `300` cm |
| Jumlah kolom | `1` |
| Panjang stok besi | `12` m |

**Hasil yang diharapkan:**
- Panjang 1 begel = (25×2) + (50×2) + (12×10) = **270 cm**
- Begel per batang = floor(1200 / 270) = **4 begel/batang**
- Jumlah begel per kolom = 300/15 + 1 = **21 begel**
- Batang besi dibutuhkan = ceil(21/4) = **6 batang**
- Berat per meter = (10²/162) = **0.617 kg/m**

---

### 🏗️ Kalkulator Tulangan Kolom

**Contoh kasus:** Kolom 50×50cm, tulangan ø16mm, 16 biji, tinggi 4m

| Input | Nilai |
|-------|-------|
| Ukuran kolom | `50` cm |
| Diameter besi | `16` mm |
| Jumlah besi per kolom | `16` biji |
| Tinggi kolom | `4` m |
| Jumlah kolom | `1` |
| Panjang stok besi | `12` m |

**Hasil yang diharapkan:**
- Overlap = 40 × 16mm = **640mm = 0.64m**
- Panjang per besi = 4 + 0.64 + 0.64 = **5.28 m**
- Batang per tulangan = ceil(5.28/12) = **1 batang**
- Total batang = ceil((16 × 1 × 5.28)/12) = **8 batang**
- Total berat = (16 × 1 × 5.28) × (16²/162) = **~42 kg**

---

### 🧱 Kalkulator Bekisting

**Contoh Balok:** sisi samping 50cm, bawah 20cm, panjang 5m

| Input | Nilai |
|-------|-------|
| Tipe | `Balok` |
| Panjang elemen | `5` m |
| Jumlah elemen | `1` |
| Sisi 1 (kiri) | `50` cm |
| Sisi 2 (kanan) | `50` cm |
| Sisi 3 (bawah) | `20` cm |

**Hasil:**
- Total luas = (0.5 + 0.5 + 0.2) × 5 = **6.0 m²**
- Dengan waste 15% = 6.0 × 1.15 = **6.9 m²**
- Triplek (122×244cm = 2.977m²) = ceil(6.9/2.977) = **3 lembar**
- Kaso 5/7 × 4m = ceil(6.9 × 4 / 4) = **7 batang**

---

## 📊 Rumus & Referensi Teknik Sipil

### Berat Besi (SNI 07-2052)
```
Berat (kg/m) = d² / 162

Contoh:
  ø8  → 8²/162  = 0.395 kg/m
  ø10 → 10²/162 = 0.617 kg/m
  ø12 → 12²/162 = 0.888 kg/m
  ø13 → 13²/162 = 1.043 kg/m
  ø16 → 16²/162 = 1.580 kg/m
  ø19 → 19²/162 = 2.228 kg/m
  ø22 → 22²/162 = 2.988 kg/m
```

### Mix Design Beton (1:2:3)
```
Per 1 m³ beton:
  Semen  : 8 zak × 40 kg = 320 kg
  Pasir  : 0.54 m³
  Kerikil: 0.77 m³
  Air    : 215 liter
  (+ waste 10%)
```

### Mortar Dinding Bata (1:4)
```
Pasangan ½ bata per m²:
  Bata   : 45 biji
  Semen  : 10 kg
  Pasir  : 0.04 m³

Pasangan 1 bata per m²:
  Bata   : 89 biji
  Semen  : 20 kg
  Pasir  : 0.08 m³
```

### Pondasi Batu Kali (SNI) per m³
```
Batu kali : 1.2 m³
Semen     : 163 kg
Pasir     : 0.52 m³
```

### Cat Dinding
```
Daya sebar cat tembok: 10 m²/liter/lapis
Plamir/sealer        : 5 m²/kg
(+ waste 10%)
```

---

## 👥 Manajemen User & Role

### Role Sistem

| Role | Hak Akses |
|------|-----------|
| **Admin** | Semua fitur + manajemen user, lihat semua data |
| **User** | Kalkulator, proyek sendiri, inventori sendiri |

### Aturan Penting:
- **User pertama** yang mendaftar otomatis menjadi **Admin**
- Admin dapat mengubah role user lain
- Admin tidak dapat menghapus akunnya sendiri
- Token sesi berlaku **24 jam** (konfigurasi di `CONFIG.TOKEN_EXPIRY_HOURS`)

### Cara Ubah Role:
1. Login sebagai Admin
2. Klik menu **Manajemen User** di sidebar
3. Klik dropdown role pada user yang dituju
4. Pilih role baru → tersimpan otomatis

---

## 🔧 Troubleshooting

### ❌ "Sesi tidak valid. Silakan login kembali."
**Penyebab:** Token kadaluarsa atau spreadsheet ID salah.

**Solusi:**
1. Cek `SPREADSHEET_ID` di `Code.gs` sudah benar
2. Logout lalu login kembali
3. Pastikan Spreadsheet tidak dihapus

---

### ❌ Aplikasi blank/putih setelah deploy
**Penyebab:** Ada error di HTML template.

**Solusi:**
1. Buka GAS Editor → klik **Execution Log**
2. Cari baris error berwarna merah
3. Pastikan nama file HTML sama persis: `index`, `style`, `app` (tanpa `.html`)
4. Pastikan tidak ada karakter aneh di awal/akhir file

---

### ❌ "Server error: Cannot read properties of undefined"
**Penyebab:** Sheet belum diinisialisasi.

**Solusi:**
1. Jalankan fungsi `initializeSpreadsheet()` di `InitSpreadsheet.gs`
2. Pastikan semua 7 sheet sudah ada di Spreadsheet

---

### ❌ Gambar/icon tidak muncul
**Penyebab:** Service Worker memblokir asset luar.

**Solusi:**
1. Clear browser cache: **Ctrl+Shift+Delete**
2. Di DevTools (F12) → Application → Service Workers → **Unregister**
3. Refresh halaman

---

### ❌ "Akses ditolak" saat deploy
**Penyebab:** Permission deployment salah.

**Solusi:**
1. Klik **Deploy** → **Kelola deployment**
2. Edit deployment yang ada
3. Pastikan **"Siapa yang punya akses"** = `Semua orang`
4. Klik **Deploy** lagi

---

### ❌ Hitungan tidak tersimpan ke proyek
**Penyebab:** Belum memilih proyek aktif.

**Solusi:**
1. Klik dropdown **"Pilih Proyek"** di navbar atas
2. Pilih proyek yang diinginkan
3. Lakukan perhitungan kembali

---

## ❓ FAQ

**Q: Apakah data aman di Google Spreadsheet?**
> A: Data disimpan di Google Drive dengan keamanan standar Google. Pastikan Spreadsheet tidak dibagikan ke publik. Gunakan email Google yang aman.

**Q: Berapa banyak user yang bisa menggunakan aplikasi?**
> A: Google Apps Script memiliki batas 30 request/detik. Untuk tim kecil (1–20 user) sangat cukup.

**Q: Apakah bisa digunakan offline?**
> A: Kalkulator utama memerlukan koneksi untuk menggunakan rumus dari server. Service Worker meng-cache UI sehingga aplikasi tetap dapat dibuka offline, namun hasil perhitungan memerlukan koneksi.

**Q: Bagaimana cara backup data?**
> A: Data ada di Google Spreadsheet — download sebagai Excel kapan saja dari File → Download → Microsoft Excel.

**Q: Bisakah menambah kalkulator baru?**
> A: Ya! Tambahkan fungsi `calcNama(data)` di `Code.gs`, tambahkan case di switch router `doPost`, dan tambahkan page renderer di `renderCalcPage()` di `app.html`.

**Q: Apakah bisa digunakan di beberapa proyek konstruksi sekaligus?**
> A: Ya! Buat proyek berbeda di menu **Proyek**, lalu pilih proyek aktif sebelum melakukan perhitungan. Setiap perhitungan tersimpan ke proyek yang aktif.

---

## 📞 Kontribusi & Pengembangan

Untuk menambah fitur atau melaporkan bug, silakan buat Issue atau Pull Request di repository ini.

---

<div align="center">

**Dibuat dengan ❤️ untuk para profesional sipil Indonesia**

![Made with GAS](https://img.shields.io/badge/Made%20with-Google%20Apps%20Script-4285F4?style=flat&logo=google&logoColor=white)
![Dark Mode](https://img.shields.io/badge/UI-Dark%20Mode-0f0f23?style=flat)
![PWA](https://img.shields.io/badge/PWA-Enabled-5A0FC8?style=flat)

</div>
