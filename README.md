# SIBANTU — Sistem Pengajuan & Penilaian Awal Bantuan Biaya Pendidikan

Aplikasi web fullstack untuk mengotomasi proses pengajuan, validasi administrasi, dan penilaian awal bantuan biaya pendidikan sekolah sebelum tahap survei rumah, dirancang untuk menangani skala **1.000+ siswa**.

---

## 1. Pemahaman terhadap Permasalahan

Sekolah dengan lebih dari 1.000 siswa menghadapi bottleneck operasional pada pengelolaan program bantuan biaya pendidikan karena alur kerja masih sepenuhnya manual:

1. **Beban input manual ke Excel:** Operator harus memeriksa berkas fisik siswa satu per satu dan mengetik ulang ke Microsoft Excel, sehingga memakan waktu lama dan rentan salah ketik atau duplikasi NISN.
2. **Inkonsistensi penilaian awal:** Asesor mengevaluasi kelayakan secara manual tanpa pembobotan baku yang dihitung otomatis, sehingga dua siswa dengan kondisi ekonomi serupa bisa mendapat penilaian berbeda.
3. **Sulitnya melacak status dan audit keputusan:** Transisi dari pengajuan awal, pemeriksaan berkas (seperti SKTM), rekomendasi survei rumah, hingga keputusan kelayakan akhir tersebar di berbagai file dan catatan terpisah.
4. **Prioritas survei rumah tidak terstruktur:** Dengan jumlah pendaftar besar, tim survei membutuhkan daftar prioritas yang terurut secara objektif sebelum terjun ke lapangan.

---

## 2. Pendekatan Penyelesaian Masalah

Aplikasi ini memotong pekerjaan berulang pada tahap administrasi dan penilaian awal dengan tetap menjaga kontrol manusia (asesor dan tim survei) pada keputusan final:

1. **Digitalisasi Pengajuan & Impor Batch CSV:**
   - Siswa atau operator dapat mengisi formulir tervalidasi (NISN 10 digit unik, penghasilan orang tua, jumlah tanggungan, status tempat tinggal, kondisi keluarga, serta simulasi unggah SKTM dan kepemilikan KIP/PKH).
   - Tersedia fitur **Impor CSV** (mendukung pemisah koma maupun titik koma dari Excel) untuk memigrasi atau menginput ratusan data sekaligus sambil mendeteksi duplikat NISN dan baris tidak valid.
2. **Engine Penilaian Awal Otomatis (Weighted Scoring 0–100):**
   - Setiap pengajuan langsung dinilai secara deterministik di server menggunakan 5 kriteria berbobot transparan:
     - **Penghasilan per Kapita** (`penghasilanOrtu / jumlahTanggungan`) — maksimal **40 poin**
     - **Kelengkapan SKTM & Kepemilikan KIP/PKH** — maksimal **25 poin** (18 poin SKTM dengan berkas, atau 8 poin bila mengaku punya SKTM tanpa berkas + flag anomali; ditambah 7 poin untuk KIP/PKH)
     - **Jumlah Tanggungan Keluarga** — maksimal **15 poin**
     - **Status Tempat Tinggal** (`tidak_layak`, `menumpang`, `kontrak`, `milik_sendiri`) — maksimal **10 poin**
     - **Kondisi Keluarga** (`yatim_piatu`, `yatim`, `piatu`, `lengkap`) — maksimal **10 poin**
   - Sistem menghasilkan rekomendasi awal otomatis:
     - `DIREKOMENDASIKAN_SURVEI` (skor ≥ 70 tanpa anomali berkas)
     - `PERLU_VERIFIKASI` (skor 50–69, atau skor tinggi tetapi berkas SKTM belum diunggah)
     - `TIDAK_MEMENUHI` (skor < 50)
3. **Dashboard Skala 1.000+ Siswa & Audit Trail:**
   - Tabel dengan **server-side pagination, pencarian (NISN/nama/kelas), filter status/anomali, dan pengurutan skor tertinggi** agar tetap responsif untuk 1.050+ data.
   - Asesor dapat meninjau rincian skor per kriteria, memverifikasi berkas, menyetujui lanjut survei, atau melakukan **override rekomendasi sistem** dengan catatan alasan wajib yang tercatat di log audit.
4. **Manajemen Hasil Survei Rumah & Ekspor Laporan:**
   - Antrean khusus untuk siswa berstatus `Lanjut Survei` agar tim survei mencatat skor kondisi lapangan (1–5), kesesuaian data aktual, dan keputusan akhir (`Layak Bantuan` / `Tidak Layak`), lalu mengekspor hasilnya ke CSV.

---

## 3. Asumsi dan Keputusan Teknis

| Aspek | Keputusan | Alasan |
| :--- | :--- | :--- |
| **Arsitektur** | Fullstack Monolith (**Next.js App Router** + Route Handlers) | Menyediakan frontend dan backend validasi/scoring nyata dalam satu repositori dan satu perintah `npm run dev` tanpa setup CORS atau server terpisah. |
| **Database** | **SQLite** lokal via `@libsql/client` + **Drizzle ORM** | Zero-config saat dijalankan oleh reviewer (tidak perlu menginstal PostgreSQL atau Docker), tetap mendukung query SQL, index, pagination server-side, dan relasi audit log. |
| **Seeding Otomatis** | Auto-seed **1.050 data siswa deterministik** saat boot pertama | Langsung mendemonstrasikan skenario sekolah dengan >1.000 siswa termasuk data lintas tahap (penilaian awal, anomali SKTM, antrean survei, hingga keputusan akhir). |
| **Validasi Data** | **Zod** shared schema (client & server) + unique constraint NISN | Mencegah kesalahan input data dan duplikasi NISN sebelum masuk database. |
| **Dokumen Pendukung** | Simulasi metadata file (nama & ukuran berkas SKTM) | Sesuai pedoman teknis tanpa integrasi verifikasi eksternal/OCR, namun tetap memvalidasi kelengkapan lampiran secara otomatis. |
| **Autentikasi / Role** | **Role Switcher simulasi** (`Admin`, `Siswa`, `Operator`, `Asesor`) | Memudahkan demonstrasi perspektif tiap peran tanpa membebani reviewer dengan proses login/registrasi berulang. |
| **Pengujian** | **Vitest** untuk unit test scoring engine, validasi Zod, dan parser CSV | Memastikan akurasi perhitungan bobot, penanganan edge-case (penghasilan Rp 0, pembagian nol, anomali SKTM), dan keandalan parsing CSV. |

### Asumsi Domain
- Penghasilan orang tua dihitung per bulan dalam Rupiah dan dinormalisasi per kapita (`penghasilanOrtu / jumlahTanggungan`) agar keluarga berpenghasilan sama tetapi tanggungan lebih banyak mendapat prioritas lebih tinggi.
- Siswa yang mengklaim memiliki SKTM tetapi belum melampirkan berkas tidak otomatis ditolak, melainkan ditandai sebagai anomali dokumen dan diarahkan ke status `PERLU_VERIFIKASI` untuk dicek operator.

---

## 4. Cara Menjalankan Aplikasi

### Prasyarat
- **Node.js** v20+ (diuji pada Node.js v24.22.0) dan **npm**.

### Langkah Instalasi & Menjalankan
```bash
# 1. Masuk ke folder aplikasi
cd bantuan-pendidikan

# 2. Instal dependensi
npm install

# 3. Jalankan aplikasi (database SQLite di data/bantuan.db otomatis dibuat & diisi 1.050 data dummy)
npm run dev
```

Buka browser dan akses `http://localhost:3000`.

### Perintah Tambahan
- **Menjalankan ulang seed / reset ke 1.050 data awal:**
  ```bash
  npm run seed:reset
  ```
- **Menjalankan unit test (scoring engine, validasi, CSV parser):**
  ```bash
  npm test
  ```
- **Build & jalankan mode produksi:**
  ```bash
  npm run build
  npm start
  ```

### Data Demo & Sampel CSV
- Database otomatis terisi **1.050 pengajuan siswa sintetis** saat aplikasi pertama kali diakses.
- Tersedia file contoh CSV siap impor di [`sample-data/pengajuan-siswa-sample.csv`](./sample-data/pengajuan-siswa-sample.csv) (10 siswa) atau tombol **"Muat Contoh CSV (5 Siswa)"** langsung di tab **Impor CSV (Batch)**.

---

## 5. Keterbatasan Solusi dan Potensi Pengembangan

### Keterbatasan Saat Ini
1. **Tanpa autentikasi & otorisasi produksi:** Role switcher bersifat simulasi UI sehingga pembatasan hak akses belum ditegakkan dengan sesi/JWT berbasis server.
2. **Simulasi dokumen tanpa penyimpanan objek & OCR:** Nama dan ukuran berkas SKTM dicatat sebagai metadata tanpa penyimpanan file fisik ke object storage atau verifikasi keaslian ke instansi eksternal (Dukcapil/DTKS).
3. **Bobot kriteria bersifat statis:** Bobot penilaian awal didefinisikan di kode (`src/lib/constants.ts`) dan belum memiliki halaman pengaturan bobot dinamis per tahun ajaran.
4. **Database single-file SQLite:** Cocok untuk demonstrasi dan skala satu sekolah kecil-menengah, tetapi belum dirancang untuk akses tulis konkuren multi-server.

### Potensi Pengembangan Berikutnya
1. **Autentikasi RBAC & SSO Sekolah:** Login terpisah untuk Siswa/Orang Tua, Operator, Asesor, Surveyor, dan Kepala Sekolah.
2. **Integrasi Storage & Verifikasi Dokumen:** Unggah berkas ke S3/Cloud Storage dan ekstraksi data SKTM otomatis menggunakan OCR.
3. **Konfigurasi Bobot & Kuota Dinamis:** Admin sekolah dapat mengatur bobot kriteria, ambang skor survei, serta kuota penerima bantuan per semester dari UI.
4. **Notifikasi Status Otomatis:** Pengiriman status pengajuan dan jadwal survei rumah ke orang tua melalui WhatsApp/Email gateway.
