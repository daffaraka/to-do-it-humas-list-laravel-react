# Perubahan Aplikasi - 11 Desember 2026

## Penilaian

- Menambahkan penilaian Ketepatan Waktu pada pekerjaan selesai.
- Menambahkan penilaian Ketelitian menggunakan rating 1–5 bintang.
- Nilai Ketelitian menggunakan skala maksimal 100 poin.
- Rating Ketelitian dapat diedit langsung dari kartu pekerjaan.
- Menambahkan Catatan Penilaian pada:
  - Penilaian Individual.
  - Penilaian Departemen.
  - Pekerjaan biasa yang sudah selesai.
  - Setiap occurrence pekerjaan mengulang.
- Catatan penilaian tersimpan berdasarkan pegawai, departemen, task, atau occurrence terkait.
- Menambahkan kolom Ketelitian pada Raport Penilaian Individual.
- Menambahkan Master Bobot Komponen di tab Raport Penilaian.
- Komponen bobot yang tersedia:
  - KPI.
  - Ketepatan Waktu.
  - Ketelitian.
  - Avicenna Way.
- Total bobot divalidasi agar berjumlah 100%.
- Nilai Akhir mengikuti bobot komponen yang telah diatur.

## Pekerjaan Mengulang

- Menambahkan dukungan pekerjaan mengulang Harian, Mingguan, dan Bulanan.
- Pekerjaan mengulang Harian tidak membuat occurrence pada Sabtu dan Minggu.
- Menambahkan input Deskripsi Pekerjaan yang dapat diedit langsung.
- Status occurrence dapat dipindahkan tanpa refresh halaman.
- PIC, collaborator, dan admin dapat mengubah status occurrence.
- Status yang tersedia:
  - New.
  - Progress.
  - Selesai.
- Waktu penyelesaian occurrence disimpan untuk menentukan keterlambatan.
- Occurrence yang selesai melewati tanggal target diberi label Terlambat.
- Menambahkan alert target selesai:
  - Target selesai.
  - Batas selesai hari ini.
  - Terlambat beberapa hari.
  - Selesai tepat waktu.
  - Selesai terlambat.
- Menambahkan rating Ketepatan Waktu dan Ketelitian pada occurrence selesai.
- Menambahkan Catatan pada setiap occurrence selesai.
- Kalender mengikuti aturan weekend dan status occurrence terbaru.

## Tampilan dan Label

- Mengubah label navigasi “Buat KPI” menjadi “Buat WIG atau Program Kerja”.
- Mengubah “Klasifikasi Dashboard KPI” menjadi “Klasifikasi Dashboard Pekerjaan”.
- Merapikan posisi penilaian dan catatan agar berada di bawah informasi utama kartu.

## Validasi

- Build TypeScript berhasil.
- Validasi syntax PHP berhasil.
- Perubahan sudah dipush ke GitHub.

## Commit

- Commit: `7e746de`
- Pesan commit: `feat: tambah penilaian dan aturan pekerjaan mengulang`
