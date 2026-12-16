# Knowledge Base Fitur-Fitur Aplikasi
## Aplikasi TimePro IT & Branding

Dokumen ini menjelaskan secara menyeluruh bagaimana setiap fitur di aplikasi **TimePro IT & Branding** bekerja, manfaatnya bagi tim, aturan perhitungan di balik layar, pembagian hak akses, serta jawaban atas pertanyaan yang paling sering muncul.

---

## 1. Peta Modul dan Fungsi Utama

Aplikasi ini dibagi menjadi **5 pilar utama** yang saling terhubung. Pekerjaan yang Anda perbarui di papan tugas akan otomatis memperbarui kalender, pengingat, beban kerja (workload), hingga rapor penilaian tanpa perlu input ulang.

```mermaid
flowchart TD
    Start(("○ Start")) --> Master["Master Data"]
    Master --> Project["WIG & Board"]
    Project --> Tugas["Tugas & Rutin"]
    Tugas --> Kalender["Kalender & Pengingat"]
    Tugas --> Workload["Beban Kerja"]
    Tugas --> Penilaian["Rapor Penilaian"]
    Budaya["Avicenna Way"] --> Penilaian
    Penilaian --> End((("● End")))
```

---

## 2. Bedah Fitur Secara Mendalam

### 2.1 Manajemen WIG dan Non WIG (Program Kerja)
- **Lokasi Menu**: `Dashboard Project > Lihat WIG`
- **Masalah yang Diselesaikan**: Sering kali tim sibuk bekerja setiap hari, tetapi lupa apakah pekerjaannya sudah mendukung target besar departemen. Fitur ini memisahkan secara tegas antara **WIG** (target utama strategis) dan **Non WIG** (program kerja operasional rutin).
- **Cara Kerja**:
  - Pengguna memilih departemen terlebih dahulu pada halaman klasifikasi departemen.
  - Setiap **WIG** dapat memiliki beberapa **Board** (papan proyek) di bawahnya.
  - Progress atau persentase ketercapaian Board dihitung secara otomatis dari bobot dan status penyelesaian tugas-tugas di dalamnya.
  - Mendukung pencatatan **Lead Measure** (aktivitas pendorong target) lengkap dengan target angka, satuan, dan periode.

### 2.2 Papan Tugas Kanban (Pekerjaan Biasa)
- **Lokasi Menu**: Klik salah satu **Board** dari halaman `Lihat WIG`
- **Masalah yang Diselesaikan**: Menghilangkan kebingungan tentang "siapa mengerjakan apa" dan "sudah sampai mana progresnya".
- **Fitur di Dalamnya**:
  - **3 Kolom Status**: `New`, `Progress`, dan `Selesai`. Mendukung geser kartu (*drag-and-drop*) antar kolom maupun pengaturan urutan atas-bawah.
  - **Filter Cepat**: Menyaring kartu berdasarkan **Label**, **PIC**, **Prioritas**, dan **Kata Kunci Pencarian**.
  - **Detail Kartu Lengkap**: Checklist sub-tugas, diskusi komentar, tautan dokumen, lampiran, PIC utama, dan multi-Collaborator.
  - **Riwayat Aktivitas**: Mencatat secara otomatis siapa yang membuat, memperbarui, dan menyelesaikan tugas beserta waktunya.
  - **Indikator Sisa Waktu**: Menampilkan pengingat otomatis (*Sisa waktu X hari*, *Batas waktu hari ini*, atau *Terlewat X hari*).

### 2.3 Pekerjaan Mengulang (Recurring Tasks)
- **Lokasi Menu**: Tab `Pekerjaan Mengulang` di dalam **Board**
- **Masalah yang Diselesaikan**: Pegawai tidak perlu lagi membuat kartu tugas yang sama berulang-ulang setiap hari, minggu, atau bulan.
- **Aturan Kerja Khusus**:
  - Mendukung 3 pola: **Harian**, **Mingguan**, dan **Bulanan**.
  - **Aturan Hari Kerja**: Pekerjaan mengulang **Harian** otomatis melewati hari **Sabtu dan Minggu**, sehingga pegawai tidak dianggap terlambat pada hari libur akhir pekan.
  - **Status Per Jadwal (Occurrence)**: Setiap tanggal kemunculan dapat diubah statusnya (*New*, *Progress*, *Selesai*) secara langsung oleh PIC, Collaborator, maupun Admin tanpa memuat ulang halaman.
  - **Pelacakan Keterlambatan Otomatis**: Sistem menyimpan waktu penyelesaian setiap jadwal untuk membedakan mana yang *Selesai tepat waktu* dan mana yang *Selesai terlambat*.
  - **Penilaian & Catatan Per Jadwal**: Setiap jadwal rutin yang selesai bisa diberi rating ketelitian serta catatan evaluasi tersendiri.

### 2.4 Pengingat dan Kalender Terpadu
- **Lokasi Menu**: `Kalender > Lihat Pengingat / Kalender Kerja / Kalender Publikasi / Kalender Meeting`
- **Masalah yang Diselesaikan**: Memudahkan pegawai melihat tenggat waktu yang mendekat dan mencegah bentrok jadwal antar kegiatan.
- **Perbedaan 4 Tampilan**:
  1. **Lihat Pengingat**: Tampilan daftar terfokus pada pekerjaan pegawai di bulan berjalan, bisa difilter berdasarkan nama pegawai dan status.
  2. **Kalender Kerja**: Tampilan kalender bulanan untuk seluruh tugas (termasuk jadwal pekerjaan mengulang yang sudah mengikuti aturan akhir pekan).
  3. **Kalender Publikasi**: Tampilan kalender yang disaring khusus untuk jadwal publikasi/konten.
  4. **Kalender Meeting**: Tampilan kalender khusus jadwal rapat tim.
- **Fitur Tambahan**: Dilengkapi tombol **Cetak (Print)** untuk mencetak tampilan kalender bulanan.

### 2.5 Avicenna Way (Log Budaya Kerja + Analisis AI)
- **Lokasi Menu**: `Dashboard Project > Avicenna Way` (untuk pengisian) dan `Dashboard Penilaian > Avicenna Way` (untuk laporan)
- **Masalah yang Diselesaikan**: Membudayakan nilai-nilai organisasi melalui contoh nyata harian dan memudahkan pimpinan memantau tingkat kedisiplinan tim.
- **5 Kategori Nilai**:
  1. **Integritas**
  2. **Profesional**
  3. **Adaptif**
  4. **Dedikatif**
  5. **Sinergi**
- **Keunggulan Fitur**:
  - **Pengelompokan Berdasarkan Tanggal**: Data log dikelompokkan rapi per tanggal agar mudah ditelusuri.
  - **Perilaku Favorit**: Anggota tim bisa memberi simbol bintang pada perilaku terbaik; sistem otomatis merekap perolehan bintang terbanyak.
  - **AI Avicenna Way**: Membantu mengevaluasi teks perilaku yang ditulis, menentukan kategori paling dominan, memberi penjelasan, dan memberi saran penguatan perilaku.
  - **Ekspor Excel Multi-Sheet**: Seluruh 5 kategori dapat diunduh menjadi 1 file Excel dengan 5 tab sheet terpisah.

### 2.6 Pusat Penilaian (Dashboard Penilaian)
- **Lokasi Menu**: `Dashboard Penilaian`
- **Terdiri dari 4 Ruang Kerja (Tab)**:
  1. **Penilaian (Departemen, Individual, & Raport)**:
     - Menghitung **Nilai Akhir** pegawai dari 5 komponen yang bobotnya bisa diatur Admin (total wajib **100%**):
       - **WIG**: Capaian target utama.
       - **Non WIG (Program Kerja)**: Capaian program kerja operasional.
       - **Ketepatan Waktu**: Dihitung otomatis dari persentase tugas yang selesai sebelum/pada batas waktu.
       - **Ketelitian**: Dinilai menggunakan rating **1 hingga 5 bintang** (maksimal 100 poin), dapat diisi langsung dari kartu tugas selesai maupun per board.
       - **Avicenna Way**: Tingkat kedisiplinan pengisian log budaya kerja.
     - Dilengkapi **Catatan Penilaian** di tingkat departemen, individu, tugas biasa selesai, dan setiap occurrence pekerjaan mengulang.
     - Dilengkapi **Preview Rapor Individu** untuk melihat rincian nilai secara transparan.
  2. **Eksekutif**: Ringkasan angka strategis (total tugas, selesai, berjalan, terlambat, persentase capaian) untuk pemantauan cepat oleh pimpinan.
  3. **Workload (Beban Kerja)**: Peta beban kerja setiap PIC. Otomatis memberi tanda **Overload** jika PIC memegang **8 atau lebih tugas aktif** atau memiliki **3 atau lebih tugas terlambat**, sehingga pimpinan bisa segera membagi ulang tugas.
  4. **Avicenna Way (Rekap)**: Laporan kedisiplinan dan perolehan bintang favorit per departemen dan pegawai.

### 2.7 Export Timeline Excel & Notifikasi
- **Export Timeline**: Mengunduh data jadwal dan pekerjaan pegawai terpilih ke file `.xlsx` dengan satu sheet terpisah per pegawai. Sangat membantu untuk pelaporan rapat atau arsip bulanan.
- **Notifikasi Real-Time**: Ikon lonceng di bagian atas memberi tahu jika ada pembaruan terkait tugas Anda. Klik notifikasi untuk langsung melompat ke papan tugas terkait, atau klik **Tandai semua dibaca**.

### 2.8 Master Data
- **Lokasi Menu**: `Master Data`
- **Fungsi**: Mengelola 9 tabel induk sistem (*Pengguna*, *Departemen*, *Role*, *KPI*, *Board*, *Tugas*, *Kategori Program*, *Bobot Pekerjaan*, dan *Label*) yang dilengkapi pencarian cepat, penyaringan kolom, pengurutan, dan pembagian halaman (pagination).

---

## 3. Matriks Hak Akses Pengguna

Aplikasi menerapkan pembatasan data berbasis jabatan (**Role**) dan cakupan **Departemen** agar informasi tetap aman dan rapi:

| Peran (Role) | Cakupan Data yang Dilihat | Wewenang Utama |
|---|---|---|
| **Admin** | Semua departemen dan semua pegawai | Akses penuh: mengelola Master Data, mengatur bobot penilaian (100%), memberi nilai bintang Ketelitian, menulis catatan penilaian, dan melihat seluruh laporan. |
| **Kepala Departemen** | Departemen yang diizinkan | Memantau pekerjaan tim, WIG/Program Kerja, beban kerja (Workload), penilaian departemen & individu, serta laporan Avicenna Way. |
| **Supervisor** | Departemen/tim yang diberikan | Memantau status pekerjaan tim, membantu mengatur progres tugas, serta melihat laporan sesuai cakupan departemennya. |
| **Staff** | Departemen sendiri, tugas sebagai PIC, dan tugas sebagai Collaborator | Mengerjakan tugas, mengubah status tugas sendiri maupun tugas rutin (PIC/Collaborator), mengisi log Avicenna Way, serta melihat pengingat dan kalender. |

> [!IMPORTANT]
> Pembatasan akses departemen dijaga langsung oleh sistem server (backend). Seorang pegawai tidak akan bisa melihat data departemen lain kecuali memang diberikan akses oleh Admin melalui pengaturan **Role** atau **Akses Departemen Tambahan** di Master Data.

---

## 4. Pertanyaan yang Sering Diajukan (FAQ)

### Mengapa saya tidak bisa melihat pekerjaan dari departemen lain?
Karena sistem membatasi tampilan data sesuai departemen utama Anda dan izin pada jabatan (Role) Anda. Jika Anda memang perlu melihat departemen lain untuk kebutuhan koordinasi lintas tim, hubungi **Admin** untuk menambahkan izin departemen pada akun Anda di menu **Master Data**.

### Mengapa tombol pengaturan Bobot Penilaian atau Bintang Ketelitian tidak bisa saya klik?
Pengubahan **Master Bobot Komponen**, pemberian **Bintang Ketelitian**, dan penulisan **Catatan Penilaian** hanya dibuka untuk akun dengan peran **Admin** agar standar penilaian tetap objektif dan terjaga.

### Mengapa tugas rutin harian saya tidak muncul di hari Sabtu dan Minggu?
Secara aturan sistem, pekerjaan mengulang dengan pola **Harian** memang otomatis melewati hari Sabtu dan Minggu (akhir pekan) agar jadwal dan perhitungan ketepatan waktu sesuai dengan hari kerja efektif.

### Mengapa nilai Ketepatan Waktu saya berkurang padahal tugas sudah saya kerjakan?
Sistem menghitung ketepatan waktu berdasarkan kapan kartu tugas dipindahkan ke kolom **Selesai**. Jika pekerjaan sebenarnya sudah selesai kemarin tetapi Anda baru menggeser kartunya melewati tanggal batas waktu (deadline), sistem akan mencatatnya sebagai *Selesai terlambat*. Biasakan segera memperbarui status kartu begitu tugas tuntas.

### Bagaimana cara agar tugas saya bisa ikut dikerjakan dan dilihat oleh rekan satu tim?
Buka kartu tugas Anda, lalu tambahkan nama rekan tersebut pada kolom **Collaborator**. Setelah ditambahkan, tugas tersebut akan otomatis muncul di daftar pengingat rekan Anda, dan ia juga bisa ikut memperbarui status pekerjaan tersebut.

### Saya lupa kapan saja jadwal rapat atau publikasi bulan ini, harus cek di mana?
Klik menu **Kalender** di bilah navigasi atas, lalu pilih **Kalender Publikasi** untuk jadwal konten atau **Kalender Meeting** untuk jadwal rapat.
