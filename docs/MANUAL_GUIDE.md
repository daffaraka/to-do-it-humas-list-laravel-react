# Panduan Pengguna (User Manual Guide)
## Aplikasi TimePro IT & Branding

Dokumen ini disusun sebagai panduan operasional harian bagi seluruh pegawai (Admin, Kepala Departemen, Supervisor, dan Staff) dalam menggunakan aplikasi **TimePro IT & Branding**. Bahasa yang digunakan dirancang sesederhana mungkin agar mudah dipahami oleh pengguna baru maupun non-teknis.

---

## 1. Gambaran Umum Aplikasi

**TimePro IT & Branding** adalah ruang kerja digital untuk merencanakan target kerja, mencatat tugas harian maupun tugas rutin, memantau jadwal di kalender, mencatat budaya kerja (Avicenna Way), serta melihat rapor kinerja secara transparan.

Secara garis besar, alur kerja harian di aplikasi ini mengikuti urutan berikut:

```mermaid
flowchart LR
    Start(("○ Start")) --> Login["Masuk Aplikasi"]
    Login --> CekTugas["Cek Pengingat"]
    CekTugas --> BukaPapan["Buka Papan Tugas"]
    BukaPapan --> Kerjakan["Ubah Status Tugas"]
    Kerjakan --> LogBudaya["Isi Avicenna Way"]
    LogBudaya --> Pantau["Lihat Dashboard Penilaian"]
    Pantau --> End((("● End")))
```

---

## 2. Mengenal Tampilan Utama (Navigasi Atas)

Setelah berhasil masuk (login), Anda akan melihat bilah navigasi utama di bagian atas layar:

| Nama Menu | Sub-Menu | Fungsi Utama |
|---|---|---|
| **Dashboard Penilaian** | Penilaian, Eksekutif, Workload, Avicenna Way | Melihat nilai kinerja departemen dan individu, rapor nilai akhir, pembagian beban kerja tim, serta rekap budaya kerja. |
| **Dashboard Project** | Lihat WIG, Avicenna Way | Mengakses daftar target utama (WIG), program kerja (Non WIG), papan tugas (Kanban), serta mengisi log perilaku harian Avicenna Way. |
| **Kalender** | Lihat Pengingat, Kalender Kerja, Kalender Publikasi, Kalender Meeting | Melihat daftar pengingat tugas pribadi/tim dan memantau jadwal dalam tampilan kalender bulanan. |
| **Master Data** | Pengguna, Departemen, Role, KPI, Board, Tugas, Kategori Program, Bobot, Label | Mengelola data induk aplikasi (pengaturan akun, departemen, jabatan, dan referensi sistem). |
| **Tombol Export Timeline** | (Ikon Spreadsheet di kanan atas) | Mengunduh jadwal dan daftar pekerjaan pegawai dalam bentuk file Microsoft Excel (`.xlsx`). |
| **Lonceng Notifikasi** | (Ikon Lonceng di kanan atas) | Melihat pemberitahuan terbaru terkait tugas Anda. Klik notifikasi untuk langsung menuju papan tugas terkait. |
| **Mode Terang / Gelap** | (Ikon Matahari / Bulan) | Mengganti tema tampilan layar antara mode terang (Light Mode) dan mode gelap (Dark Mode). |
| **Profil & Keluar** | Nama, Departemen, Tombol Logout | Menampilkan identitas akun aktif dan tombol untuk keluar dari aplikasi dengan aman. |

> [!TIP]
> Jika Anda membuka aplikasi melalui ponsel (layar kecil), seluruh menu di atas dapat dibuka dengan menekan tombol garis tiga (ikon menu) di pojok kiri atas.

---

## 3. Panduan Masuk dan Keluar Aplikasi

### 3.1 Cara Masuk (Login)
1. Buka alamat situs **TimePro IT & Branding** melalui browser (Google Chrome, Edge, atau Safari).
2. Masukkan **Email** dan **Kata Sandi (Password)** yang telah didaftarkan oleh Admin.
3. Tekan tombol **Masuk / Login**.
4. Anda akan diarahkan secara otomatis ke halaman **Lihat WIG** (Klasifikasi Departemen).

### 3.2 Cara Keluar (Logout)
1. Arahkan kursor ke pojok kanan atas di sebelah nama Anda.
2. Tekan ikon **Keluar (Logout)**.
3. Sesi Anda akan diakhiri secara aman.

> [!NOTE]
> Data departemen dan pekerjaan yang Anda lihat di aplikasi menyesuaikan dengan jabatan (Role) dan departemen Anda. Anda hanya akan melihat pekerjaan departemen yang diizinkan serta pekerjaan di mana Anda menjadi penanggung jawab (PIC) atau rekan kerja (Collaborator).

---

## 4. Mengelola Target (WIG) dan Program Kerja (Non WIG)

### 4.1 Membuka Daftar Target Departemen
1. Klik menu **Dashboard Project** pada navigasi atas, lalu pilih **Lihat WIG**.
2. Pilih kartu **Departemen** yang ingin Anda buka (atau pilih **Semua Departemen** jika Anda memiliki akses lintas departemen).
3. Di dalam halaman departemen, Anda akan melihat daftar **WIG (Target Utama)** beserta **Board / Papan Kerja** yang ada di bawahnya, serta daftar **Non WIG (Program Kerja)**.

### 4.2 Membuat WIG atau Program Kerja Baru
1. Pada halaman departemen, tekan tombol **Buat WIG atau Program Kerja**.
2. Pilih jenis yang ingin dibuat:
   - **WIG (KPI)**: Untuk target strategis utama yang memiliki angka awal (baseline), angka target, satuan ukur, batas waktu, dan bobot KPI.
   - **Board / Program Kerja**: Untuk papan proyek yang menampung kartu-kartu pekerjaan harian.
3. Lengkapi judul, deskripsi, departemen, tanggal mulai, target selesai, prioritas, serta kategori program (jika Non WIG).
4. Tekan **Simpan**.

---

## 5. Menggunakan Papan Tugas (Kanban) dan Pekerjaan Mengulang

Untuk mulai mengelola pekerjaan harian, klik salah satu kartu **Board** dari halaman WIG / Program Kerja. Di dalam Board terdapat dua tab utama: **Pekerjaan Biasa (Kanban)** dan **Pekerjaan Mengulang (Rutin)**.

### 5.1 Alur Pengerjaan Tugas di Papan Kanban

Setiap papan Kanban memiliki 3 kolom status yang sangat sederhana:

```mermaid
flowchart LR
    Start(("○ Start")) --> KolomNew["Kolom New"]
    KolomNew --> KolomProgress["Kolom Progress"]
    KolomProgress --> KolomSelesai["Kolom Selesai"]
    KolomSelesai --> End((("● End")))
```

1. **New**: Pekerjaan baru yang sudah direncanakan tetapi belum mulai dikerjakan.
2. **Progress**: Pekerjaan yang saat ini sedang aktif dikerjakan.
3. **Selesai**: Pekerjaan yang telah tuntas dikerjakan.

### 5.2 Membuat Tugas Baru
1. Di dalam papan tugas, tekan tombol **Tambah Tugas**.
2. Isi informasi berikut:
   - **Judul & Deskripsi**: Nama pekerjaan dan penjelasan singkatnya.
   - **PIC (Penanggung Jawab)**: Pilih pegawai utama yang bertanggung jawab.
   - **Collaborator (Rekan Kerja)**: Tambahkan rekan lain yang ikut membantu (opsional).
   - **Tanggal Mulai & Batas Waktu (Deadline)**: Tentukan kapan tugas dimulai dan harus selesai.
   - **Prioritas & Label**: Pilih tingkat kepentingan (*Low*, *Medium*, *High*) dan label kategori (*Bug*, *Feature*, *Design*, *Urgent*, dll.).
   - **Tautan Dokumen / Lampiran**: Cantumkan link Google Drive atau dokumen pendukung jika ada.
   - **Pengulangan (Opsional)**: Aktifkan hanya jika tugas ini bersifat rutin (Harian, Mingguan, atau Bulanan).
3. Tekan **Simpan**.

### 5.3 Memperbarui Status dan Detail Tugas
- **Memindahkan Status**: Anda cukup menggeser (drag-and-drop) kartu tugas dari kolom **New** ke **Progress**, lalu ke **Selesai**.
- **Membuka Detail Kartu**: Klik kartu tugas untuk:
  - Menambah atau mencentang daftar periksa (**Checklist**).
  - Menulis pembaruan atau diskusi di kolom **Komentar**.
  - Melihat **Riwayat Aktivitas** siapa saja yang membuat atau menyelesaikan tugas.
  - Melihat **Penilaian Ketepatan Waktu, Bintang Ketelitian, dan Catatan Penilaian** (ketika tugas sudah selesai).

### 5.4 Mengelola Pekerjaan Mengulang (Rutin)
Untuk tugas yang dilakukan berulang kali (misalnya pengecekan harian, laporan mingguan, atau rekap bulanan):
1. Buka tab **Pekerjaan Mengulang** di dalam Board.
2. Sistem otomatis membuatkan daftar jadwal kemunculan (**Occurrence**) sesuai polanya:
   - **Harian**: Muncul setiap hari kerja (Senin hingga Jumat). Hari Sabtu dan Minggu dilewati secara otomatis.
   - **Mingguan**: Muncul setiap pekan sesuai jadwal.
   - **Bulanan**: Muncul setiap bulan sesuai tanggal yang ditentukan.
3. PIC, Collaborator, atau Admin dapat langsung mengubah status setiap jadwal (*New*, *Progress*, *Selesai*) tanpa perlu memuat ulang halaman.
4. Perhatikan penanda warna batas waktu:
   - **Batas selesai hari ini**: Tugas jatuh tempo hari ini.
   - **Terlambat X hari**: Tugas melewati tanggal target dan belum selesai.
   - **Selesai tepat waktu**: Diselesaikan pada atau sebelum tanggal target.
   - **Selesai terlambat**: Diselesaikan setelah melewati tanggal target.

> [!IMPORTANT]
> Pastikan Anda memindahkan status tugas ke **Selesai** segera setelah pekerjaan tuntas. Sistem mencatat tanggal penyelesaian secara otomatis untuk menghitung nilai **Ketepatan Waktu** pada rapor Anda.

---

## 6. Menggunakan Menu Pengingat dan Kalender

### 6.1 Lihat Pengingat (Pekerjaan Saya & Tim)
1. Klik menu **Kalender**, lalu pilih **Lihat Pengingat**.
2. Secara default, halaman ini menampilkan daftar pekerjaan Anda sendiri untuk bulan berjalan, dilengkapi filter nama pegawai (sesuai akses departemen), pencarian judul, dan filter status (*Semua*, *New*, *Progress*, *Selesai*).
3. Gunakan halaman ini setiap pagi untuk mengecek pekerjaan apa saja yang harus diprioritaskan hari ini.

### 6.2 Kalender Kerja, Publikasi, dan Meeting
Klik menu **Kalender**, lalu pilih jenis kalender yang dibutuhkan:
- **Kalender Kerja**: Menampilkan seluruh jadwal pekerjaan rutin maupun non-rutin dalam tampilan kalender bulanan.
- **Kalender Publikasi**: Memfokuskan tampilan kalender khusus pada jadwal publikasi atau konten.
- **Kalender Meeting**: Menampilkan jadwal rapat tim agar tidak terjadi bentrok jadwal.

Pada halaman kalender, Anda dapat berpindah bulan menggunakan tombol panah kiri/kanan, mencari tugas tertentu, mengklik kotak tugas untuk melihat detailnya, serta menekan tombol **Cetak (Print)** jika ingin mencetak jadwal bulanan.

---

## 7. Mengisi Log Budaya Kerja (Avicenna Way)

**Avicenna Way** adalah pencatatan kebiasaan dan perilaku positif sehari-hari berdasarkan 5 nilai utama organisasi: **Integritas**, **Profesional**, **Adaptif**, **Dedikatif**, dan **Sinergi**.

### 7.1 Langkah Mengisi Log Harian
1. Klik **Dashboard Project** lalu pilih **Avicenna Way**.
2. Pilih **Departemen** Anda.
3. Pilih tab kategori nilai yang sesuai (misalnya *Integritas* atau *Sinergi*).
4. Tekan tombol **Tambah Baris** untuk mencatat perilaku baru.
5. Isi kolom-kolom berikut:
   - **Nama**: Nama pegawai yang melakukan perilaku tersebut.
   - **Tanggal**: Tanggal pelaksanaan (otomatis terisi tanggal hari ini).
   - **Perilaku yang sudah dilakukan (Kemarin)**: Ceritakan contoh nyata perilaku positif yang dilakukan.
   - **7 Habits**: Pilih atau tulis kebiasaan terkait (jika ada).
   - **Irisan Nilai Avicenna Way Lainnya**: Nilai lain yang ikut tercermin (opsional).
   - **Fasilitator**: Nama fasilitator sesi (jika diisi saat briefing/sharing).
   - **Perilaku Favorit**: Berikan tanda bintang pada perilaku yang paling menginspirasi.
6. Tekan **Simpan** (atau tunggu status penyimpanan otomatis selesai).

### 7.2 Fitur Bantuan AI dan Ekspor Excel di Avicenna Way
- **Analisis AI (AI Avicenna Way)**: Anda dapat meminta bantuan AI untuk mengecek apakah cerita perilaku yang Anda tulis sudah sesuai dengan kategori nilai yang dipilih, lengkap dengan skor dan saran perbaikannya.
- **Unduh Excel**: Tekan tombol **Download / Export Excel** untuk mengunduh seluruh catatan 5 kategori nilai ke dalam satu file Excel yang rapi.

---

## 8. Memantau Kinerja di Dashboard Penilaian

Menu **Dashboard Penilaian** memiliki 4 tab utama yang membantu pimpinan maupun pegawai memantau perkembangan kerja:

### 8.1 Tab Penilaian
Terdiri dari 3 sub-tab:
1. **Penilaian Departemen**: Menampilkan ringkasan ketercapaian seluruh departemen beserta catatan evaluasi departemen.
2. **Penilaian Individual**: Menampilkan daftar pegawai beserta jumlah pekerjaan, poin capaian, dan nilai akhirnya. Anda bisa mencari nama pegawai, memfilter departemen, dan mengurutkan nilai tertinggi.
3. **Raport Penilaian**: Menampilkan rapor lengkap setiap pegawai berdasarkan 5 komponen penilaian:
   - **WIG**
   - **Non WIG (Program Kerja)**
   - **Ketepatan Waktu**
   - **Ketelitian** (rating 1 sampai 5 bintang)
   - **Avicenna Way** (kedisiplinan mengisi log budaya)
   - Klik ikon **Mata (Preview)** pada baris pegawai untuk melihat rincian lengkap rapor, daftar tugas, dan catatan evaluasi.

> [!NOTE]
> Hanya **Admin** yang memiliki wewenang untuk mengubah **Master Bobot Komponen** (total harus tepat 100%), memberi/mengubah **Bintang Ketelitian**, serta menulis **Catatan Penilaian**.

### 8.2 Tab Eksekutif
Menampilkan ringkasan angka besar (*Total Tugas*, *Selesai*, *Sedang Berjalan*, *Terlambat*, dan *Persentase Penyelesaian*) yang bisa difilter berdasarkan departemen dan periode (Semua Waktu atau Bulan Ini). Cocok digunakan saat rapat pimpinan.

### 8.3 Tab Workload (Beban Kerja)
Menampilkan peta pembagian tugas setiap pegawai (PIC) agar pimpinan segera tahu siapa yang bebannya terlalu padat:
- Status **Sehat**: Beban tugas masih dalam batas wajar.
- Status **Overload**: Pegawai memiliki **8 atau lebih tugas aktif**, atau memiliki **3 atau lebih tugas yang terlambat**.
- Gunakan tombol **Hanya perlu perhatian** untuk langsung menyaring pegawai yang membutuhkan bantuan atau redistribusi tugas.

### 8.4 Tab Avicenna Way (Laporan Budaya)
Menampilkan rekapitulasi tingkat kedisiplinan pengisian log Avicenna Way serta perolehan bintang favorit per departemen dan per pegawai.

---

## 9. Mengunduh Jadwal Kerja ke Excel (Export Timeline)

Jika Anda membutuhkan laporan jadwal kerja tim dalam bentuk tabel Microsoft Excel:
1. Klik tombol **Export Timeline** di pojok kanan atas bilah navigasi (atau dari halaman Lihat Pengingat).
2. Pada jendela yang muncul, pilih pegawai mana saja yang ingin dimasukkan (atau pilih semua).
3. Tekan tombol **Export Excel**.
4. File `.xlsx` akan terunduh otomatis, dengan **satu tab sheet terpisah untuk setiap pegawai** agar mudah dibaca dan dicetak.

---

## 10. Mengelola Master Data

Menu **Master Data** digunakan untuk mengatur data pokok sistem. Terdapat 9 tab pengelolaan:
1. **Pengguna (Users)**: Menambah akun pegawai baru, mengubah departemen, jabatan (Role), dan akses departemen tambahan.
2. **Departemen**: Mengelola daftar nama departemen atau divisi.
3. **Role (Jabatan)**: Mengatur jenis jabatan serta departemen mana saja yang boleh dilihat oleh jabatan tersebut.
4. **KPI / WIG**: Melihat dan mengelola seluruh daftar target WIG dalam bentuk tabel.
5. **Board**: Mengelola daftar papan proyek yang ada.
6. **Tugas (Tasks)**: Melihat seluruh daftar pekerjaan lintas papan dengan filter tanggal dan pencarian cepat.
7. **Kategori Program**: Mengelola pengelompokan jenis Non WIG (Program Kerja).
8. **Bobot Pekerjaan**: Mengatur nilai bobot tingkat kesulitan atau prioritas pekerjaan.
9. **Label**: Menambah atau mengubah warna label penanda kartu tugas.

---

## 11. Tips Penggunaan Harian untuk Pegawai

1. **Pagi Hari**: Buka **Kalender > Lihat Pengingat** untuk melihat tugas yang jatuh tempo hari ini, lalu isi log **Avicenna Way** untuk perilaku baik kemarin.
2. **Saat Bekerja**: Geser kartu tugas ke kolom **Progress** agar rekan kerja dan pimpinan tahu pekerjaan sedang ditangani. Gunakan fitur **Checklist** untuk memecah pekerjaan besar menjadi langkah kecil.
3. **Selesai Bekerja**: Segera pindahkan tugas yang sudah tuntas ke kolom **Selesai** dan lampirkan tautan hasil pekerjaan di kolom dokumen agar penilaian **Ketepatan Waktu** dan **Ketelitian** tercatat optimal.
4. **Akhir Pekan / Akhir Bulan**: Buka **Dashboard Penilaian** untuk mengevaluasi pencapaian pribadi maupun tim.
