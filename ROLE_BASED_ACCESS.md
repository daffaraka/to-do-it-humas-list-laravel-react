# Role-Based Access dan Permission

Dokumen ini merangkum role, pembatasan akses, dan rancangan permission aplikasi saat ini sebagai acuan apabila sistem akan ditulis ulang menggunakan `spatie/laravel-permission`.

## Kondisi implementasi saat ini

Aplikasi belum menggunakan package permission seperti Spatie. Sistem saat ini menggunakan:

- Laravel Sanctum untuk autentikasi.
- Tabel `roles` dan relasi `users.role_id`.
- Tabel pivot `role_department_views` untuk departemen yang dapat dilihat oleh role.
- Tabel pivot `user_department_views` untuk akses departemen tambahan per user.
- Class `DepartmentVisibility` untuk membatasi data pada backend.
- Pengecekan khusus nama role `Admin` untuk akses penuh dan perubahan data penilaian.

## Role yang tersedia

Berdasarkan seeder saat ini, role yang tersedia adalah:

1. Admin
2. Staff
3. Staff Humas Jagakarsa
4. Staff Humas Cinere
5. Staff Digital Marketing & Design Jagakarsa
6. Staff Digital Marketing & Design Cinere
7. Staff IT Support Jagakarsa
8. Staff IT Support Cinere
9. Staff IT Support Pamulang
10. Staff IT Support BPS
11. Staff Programmer BPS
12. Supervisor Branding Strategi
13. Kepala Departemen IT & Branding Strategi
14. Staff SDM
15. Kepala Departemen SDM

Role khusus staff saat ini belum memiliki perbedaan permission yang tegas. Perbedaannya terutama berasal dari departemen utama dan departemen yang boleh dilihat.

## Akses saat ini

### Admin

Admin memiliki akses penuh lintas departemen, termasuk:

- Melihat semua departemen, pegawai, WIG/KPI, board, task, dan laporan.
- Mengelola user, role, departemen, KPI, board, task, label, dan master data.
- Mengubah bobot penilaian.
- Mengubah nilai Ketelitian per board.
- Mengubah catatan penilaian.
- Mengakses seluruh data penilaian dan Avicenna Way.

### Kepala Departemen

- Melihat data departemen yang diizinkan.
- Melihat pegawai dalam departemen tersebut.
- Melihat pekerjaan dan laporan tim.
- Melihat penilaian departemen dan individual.
- Melihat laporan Avicenna Way.

### Supervisor

- Melihat departemen yang diberikan.
- Melihat pegawai dalam departemen tersebut.
- Melihat pekerjaan tim.
- Melihat status pekerjaan dan laporan sesuai scope departemen.

### Staff

- Melihat pekerjaan sendiri.
- Melihat pekerjaan ketika menjadi collaborator.
- Mengubah status pekerjaan yang menjadi tanggung jawabnya.
- Memperbarui pekerjaan mengulang sebagai PIC atau collaborator.
- Melihat board sesuai departemen yang diizinkan.

## Pembatasan departemen

User non-admin dapat melihat data berdasarkan gabungan:

- Departemen utama user.
- Departemen dari role user.
- Departemen tambahan yang diberikan langsung ke user.
- Pekerjaan ketika user menjadi PIC.
- Pekerjaan ketika user menjadi collaborator.
- Board yang berada pada departemen yang diizinkan.
- Board yang terhubung dengan KPI dari departemen yang diizinkan.

Pembatasan ini harus tetap dilakukan di backend. Filter pada frontend hanya untuk tampilan dan bukan mekanisme keamanan.

## Rancangan permission Spatie

### Dashboard dan laporan

```text
view dashboard
view workload
view assessment
view assessment department
view assessment individual
view assessment report
view avicenna way
view department reports
```

### Task dan pekerjaan

```text
view tasks
view own tasks
view department tasks
create tasks
update tasks
delete tasks
change task status
update task progress
manage recurring tasks
update recurring task status
view task collaborators
```

### Board, WIG, dan Program Kerja

```text
view boards
view department boards
create boards
update boards
delete boards
view WIG
create WIG
update WIG
delete WIG
view program kerja
create program kerja
update program kerja
delete program kerja
```

### Master data

```text
view users
create users
update users
delete users
view roles
create roles
update roles
delete roles
view departments
create departments
update departments
delete departments
manage role departments
manage user departments
view labels
manage labels
view task weights
manage task weights
```

### Penilaian

```text
view assessment weights
update assessment weights
view board accuracy
update board accuracy
view assessment notes
update assessment notes
```

### Avicenna Way

```text
view avicenna logs
create avicenna logs
update avicenna logs
delete avicenna logs
analyze avicenna logs
view avicenna department summary
view avicenna report
```

### Export

```text
export timeline
export users
export assessment report
export avicenna report
```

## Rekomendasi mapping role

| Role | Permission utama |
|---|---|
| Admin | Semua permission |
| Kepala Departemen | Melihat dan mengelola pekerjaan serta laporan departemennya |
| Supervisor | Melihat dan mengelola pekerjaan tim/departemen yang diizinkan |
| Staff | Mengelola pekerjaan sendiri dan pekerjaan sebagai collaborator |
| Staff khusus departemen | Permission Staff ditambah scope departemen tertentu |

## Rekomendasi migrasi

- Gunakan Spatie untuk role dan permission berbasis aksi.
- Pertahankan scope departemen sebagai aturan tambahan setelah permission lolos.
- Jangan menjadikan setiap departemen sebagai permission.
- Gunakan permission seperti `view department tasks`, lalu batasi hasil query berdasarkan departemen.
- Berikan seluruh permission kepada role `Admin`.
- Pindahkan pengecekan manual `role.name === 'Admin'` ke permission seperti `update assessment weights` atau `manage master data`.
