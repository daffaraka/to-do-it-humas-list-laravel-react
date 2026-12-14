# Dokumentasi Aplikasi TimePro – To-Do List Humas & IT

Dokumen ini menjelaskan struktur aplikasi, pemetaan halaman (routing frontend), komponen tampilan (React), endpoint API (Laravel), hak akses, logika penilaian, serta cara menjalankan aplikasi.

Terakhir diperbarui: 14 Desember 2026.

---

## Daftar Isi

1. [Ringkasan Aplikasi](#1-ringkasan-aplikasi)
2. [Teknologi yang Digunakan](#2-teknologi-yang-digunakan)
3. [Struktur Folder](#3-struktur-folder)
4. [Arsitektur dan Alur Data](#4-arsitektur-dan-alur-data)
5. [Navigasi Menu](#5-navigasi-menu)
6. [Pemetaan Halaman, View, dan API](#6-pemetaan-halaman-view-dan-api)
7. [Hak Akses (RBAC) dan Visibilitas Departemen](#7-hak-akses-rbac-dan-visibilitas-departemen)
8. [Logika Penilaian](#8-logika-penilaian)
9. [Daftar Endpoint API](#9-daftar-endpoint-api)
10. [Struktur Database](#10-struktur-database)
11. [Performa, Cache, dan Kesiapan Load Balancer](#11-performa-cache-dan-kesiapan-load-balancer)
12. [Instalasi dan Menjalankan Aplikasi](#12-instalasi-dan-menjalankan-aplikasi)
13. [Pengujian dan Validasi](#13-pengujian-dan-validasi)
14. [Catatan dan Rekomendasi Lanjutan](#14-catatan-dan-rekomendasi-lanjutan)

---

## 1. Ringkasan Aplikasi

TimePro adalah aplikasi manajemen pekerjaan untuk tim Humas dan IT. Fitur utamanya:

| Modul | Fungsi Utama |
| --- | --- |
| WIG dan Program Kerja | Mengelola target besar (WIG/KPI) dan Program Kerja (Board) per departemen. |
| Kanban Board | Mengelola task dengan status New, Progress, dan Done, termasuk drag-and-drop, checklist, label, kolaborator, lampiran, dan komentar. |
| Pekerjaan Mengulang | Task harian, mingguan, dan bulanan dengan status per occurrence. Harian tidak membuat occurrence di Sabtu dan Minggu. |
| Kalender | Kalender Kerja, Kalender Publikasi, dan Kalender Meeting. |
| Semua Pekerjaan (Pengingat) | Ringkasan pekerjaan per PIC dan kolaborator, dengan filter bulan. |
| Avicenna Way | Lembar kerja kolaboratif penilaian perilaku (Integritas, Profesional, Adaptif, Dedikatif, Sinergi), dikelompokkan per tanggal, dengan analisis AI Gemini. |
| Dashboard Penilaian | Penilaian departemen dan individu, raport, dashboard eksekutif, workload, dan laporan Avicenna Way. |
| Master Data | Pengelolaan Users, Departments, Roles, WIG, Board, Task, Kategori Program, Bobot Pekerjaan, dan Label. |
| Export Timeline | Ekspor timeline pekerjaan per pegawai ke Excel (.xlsx). |
| Notifikasi | Pemberitahuan untuk pengguna yang sedang login (maksimal 50 terbaru). |

---

## 2. Teknologi yang Digunakan

### Backend

| Komponen | Versi / Keterangan |
| --- | --- |
| PHP | ^8.2 |
| Laravel | ^12.0 |
| Laravel Sanctum | ^4.0 (autentikasi token Bearer) |
| Database | MySQL (database `avicenna_to_do_list`) |
| Cache | Default `database`, kompatibel `file` dan `redis` |
| Pengujian | PHPUnit ^11.5 |
| AI | Google Gemini API (`GEMINI_API_KEY`) untuk analisis Avicenna Way |

### Frontend

| Komponen | Versi / Keterangan |
| --- | --- |
| React | ^19.2 |
| TypeScript | ~6.0 |
| Vite | ^8.1 |
| Tailwind CSS | ^4.3 |
| React Router | ^7.18 |
| Zustand | ^5.0 (state management) |
| Axios | ^1.18 (HTTP client) |
| @tanstack/react-table | ^9.3 (tabel Master Data) |
| @dnd-kit | Drag-and-drop Kanban |
| ExcelJS | Ekspor Excel |
| date-fns, react-datepicker | Pengolahan dan input tanggal |
| clsx, tailwind-merge | Pengelolaan class Tailwind |
| lucide-react | Ikon |
| Oxlint | Linter |

---

## 3. Struktur Folder

```text
to-do-it-humas-list-laravel-react/
├── backend/                         Laravel API
│   ├── app/
│   │   ├── Http/Controllers/API/    Controller API
│   │   ├── Http/Middleware/         CamelCaseJsonResponse, HandleNgrokCors
│   │   ├── Models/                  Model Eloquent
│   │   ├── Services/                AssessmentService (logika penilaian)
│   │   └── Support/                 DepartmentVisibility, ResponseCache
│   ├── config/penilaian_assesment.php   Konfigurasi bobot penilaian
│   ├── database/migrations/         Migrasi database
│   ├── routes/api.php               Definisi endpoint API
│   ├── tests/                       Unit dan Feature test
│   └── public/                      Hasil build frontend (disalin oleh sync-dist.js)
├── frontend/                        React + Vite
│   └── src/
│       ├── App.tsx                  Definisi routing
│       ├── layouts/ClientLayout.tsx Layout utama + login gate
│       ├── components/              Komponen UI (Header, Kanban, Kalender, Master Data, Avicenna Way, modal)
│       ├── pages/                   Halaman per route
│       ├── pages/assessment/        Sub-komponen Dashboard Penilaian
│       ├── pages_old/               Komponen lama yang masih dipakai (KpiDashboard, MasterData, Login, JobsView)
│       ├── hooks/                   Custom hooks (useAvicennaWaySheets)
│       ├── store/                   Zustand store (auth, kanban, kpi, notification, taskWeight)
│       └── lib/                     api.ts (axios + cache), avicennaWay.ts, recurrence, utils
├── mvc.md                           Dokumen ini
├── NGROK_SETUP.md                   Panduan akses lewat ngrok
└── PERUBAHAN_2026-12-11.md          Catatan perubahan 11 Desember 2026
```

---

## 4. Arsitektur dan Alur Data

```mermaid
flowchart LR
    Start(("○ Start")) --> Browser["Browser Pengguna"]
    Browser --> Router["React Router"]
    Router --> Store["Zustand Store"]
    Store --> ApiClient["Axios api.ts"]
    ApiClient --> SessionCache{"Cache Sesi?"}
    SessionCache -->|Ya| Render["Render Halaman"]
    SessionCache -->|Tidak| Laravel["Laravel API"]
    Laravel --> Auth["Sanctum Auth"]
    Auth --> Visibility["Department Visibility"]
    Visibility --> ServerCache{"Response Cache?"}
    ServerCache -->|Ya| Json["JSON camelCase"]
    ServerCache -->|Tidak| Database[("MySQL")]
    Database --> Json
    Json --> Render
    Render --> End((("● End")))
```

Penjelasan alur:

1. Pengguna membuka halaman. React Router memilih komponen halaman yang dimuat secara lazy.
2. Halaman mengambil data melalui Zustand store atau langsung lewat `cachedGet()` di `frontend/src/lib/api.ts`.
3. `cachedGet()` memakai cache `sessionStorage` yang dipisah per `userId:roleId`. Data dianggap segar selama 5 detik dan disimpan maksimal 30 detik. Setiap request non-GET yang berhasil menghapus seluruh cache sesi.
4. Request ke Laravel membawa header `Authorization: Bearer <token>`. Jika respons `401`, pengguna otomatis logout.
5. Laravel memvalidasi token Sanctum, menerapkan pembatasan departemen (`DepartmentVisibility`), lalu memeriksa `ResponseCache`.
6. Middleware `CamelCaseJsonResponse` mengubah key request camelCase menjadi snake_case dan key respons snake_case menjadi camelCase.

---

## 5. Navigasi Menu

Menu utama berada di [Header.tsx](frontend/src/components/Header.tsx).

| Menu | Sub-menu | Route |
| --- | --- | --- |
| Dashboard Penilaian | - | `/penilaian?view=department` |
| Dashboard Project | Lihat WIG | `/kpi` |
| | Avicenna Way | `/avicenna-way` |
| Kalender | Lihat Pengingat | `/view-jobs` |
| | Kalender Kerja | `/calendar` |
| | Kalender Publikasi | `/calendar?type=publikasi` |
| | Kalender Meeting | `/calendar?type=meeting` |
| Master Data | - | `/master` |

Elemen tambahan di header: tombol Export Timeline, notifikasi, mode gelap/terang, profil pengguna, dan logout. Pada layar mobile, menu ditampilkan dalam panel yang dapat dibuka-tutup.

Route `/` dialihkan otomatis ke `/kpi`. Route lama `/dashboard` dialihkan ke `/penilaian?view=department`, dan `/workload` dialihkan ke `/penilaian?tab=workload`.

---

## 6. Pemetaan Halaman, View, dan API

### 6.1 Klasifikasi Dashboard Pekerjaan (WIG dan Program Kerja)

| Item | Keterangan |
| --- | --- |
| Route | `/kpi` (daftar departemen), `/kpi/:departmentId` (dashboard departemen) |
| View | `KpiPage` → `KpiDepartmentOverview` dan `KpiDashboard` (`pages_old`) |
| API | `GET /api/kpis`, `POST/PUT/DELETE /api/kpis/{id}`, `GET /api/boards`, `POST/PUT/DELETE /api/boards/{id}`, `GET /api/departments`, `GET /api/users`, `GET /api/kategori-program-kerja` |

Fitur:

- Halaman awal menampilkan kartu per departemen berisi jumlah WIG, Program Kerja, pekerjaan, pekerjaan selesai, pegawai, persentase progres, dan jumlah kolaborator lintas departemen.
- Memilih kartu departemen membuka route `/kpi/:departmentId`, sehingga tombol Back browser kembali ke halaman departemen yang sama.
- Tab **WIG (Main Project)** menampilkan WIG beserta board di dalamnya, bobot WIG, dan sisa bobot.
- Tab **Program Kerja** menampilkan board yang tidak terhubung ke WIG.
- Filter departemen dan pencarian project/board tersedia.

### 6.2 Kanban Board

| Item | Keterangan |
| --- | --- |
| Route | `/board/:id` |
| View | `BoardPage` → `KanbanBoard`, `KanbanColumn`, `KanbanCard`, `RecurringTasksBoard`, `CardModal`, `CreateTaskModal` |
| API | `GET /api/tasks?boardId={id}`, `POST /api/tasks`, `PATCH /api/tasks/{id}`, `DELETE /api/tasks/{id}`, `POST /api/tasks/reorder`, `GET/POST /api/tasks/{id}/comments`, `GET /api/users/collaborators`, `GET /api/labels` |

Fitur:

- Kolom status: New, Progress, Done.
- Drag-and-drop antar kolom dan pengurutan ulang. Pengurutan dikirim dalam satu request `POST /api/tasks/reorder`.
- Filter label, PIC, prioritas, dan pencarian.
- Tab **Pekerjaan Biasa** dan **Pekerjaan Mengulang**.
- Detail task: deskripsi, tanggal mulai, target selesai, pengulangan, prioritas, label, checklist, kolaborator, lampiran, komentar, dan histori.
- Pekerjaan mengulang memiliki status per occurrence, waktu penyelesaian, label Terlambat, rating Ketepatan Waktu, rating Ketelitian, dan catatan.

### 6.3 Semua Pekerjaan (Lihat Pengingat)

| Item | Keterangan |
| --- | --- |
| Route | `/view-jobs` |
| View | `ViewJobsPage` |
| API | `GET /api/tasks?compact=1`, `GET /api/users` |

Fitur:

- Ringkasan pekerjaan per PIC dan kolaborator: Total Jobs, To Do, Progress, Done.
- Filter bulan per PIC (default bulan berjalan) dan pencarian judul task atau nama.
- Klik task membuka board terkait.
- Tombol Export Timeline.

### 6.4 Kalender

| Item | Keterangan |
| --- | --- |
| Route | `/calendar`, `/calendar?type=publikasi`, `/calendar?type=meeting` |
| View | `CalendarPage` → `CalendarView` |
| API | `GET /api/tasks?start_date=YYYY-MM-DD&end_date=YYYY-MM-DD`, `GET /api/kpis?compact=1` |

Fitur:

- Data diambil per rentang tanggal bulan yang tampil.
- Filter departemen, PIC, kolaborator, label, prioritas, WIG/Project, rentang tanggal, dan pencarian.
- Pekerjaan mengulang ditampilkan per occurrence mengikuti aturan akhir pekan dan status occurrence.
- Warna kartu membedakan task WIG dan Program Kerja.
- Mendukung cetak.

### 6.5 Avicenna Way

| Item | Keterangan |
| --- | --- |
| Route | `/avicenna-way` |
| View | `AvicennaWayPage` → `AvicennaWayTable`, `AvicennaWayCells`, `AvicennaWayFavoriteSummary`; hook `useAvicennaWaySheets` |
| API | `GET /api/avicenna-way`, `PUT /api/avicenna-way/{category}`, `POST /api/avicenna-way/{category}/analyze`, `GET /api/avicenna-way/department-summary` |

Fitur:

- Lima tab kategori: Integritas, Profesional, Adaptif, Dedikatif, Sinergi.
- Kolom: Nama, Tanggal, Perilaku yang sudah dilakukan (Kemarin), 7 Habits, Irisan Nilai Avicenna Way Lainnya, Fasilitator, Perilaku Favorit, AI Avicenna Way.
- Baris dikelompokkan per tanggal, urut dari tanggal terbaru (descending). Grup tanggal dapat dibuka-tutup.
- Tombol **Tambah di tanggal ini** menambahkan baris pada grup tanggal tertentu. Tombol **Tambah baris (Hari ini)** menambahkan baris bertanggal hari ini.
- Ringkasan Perilaku Favorit ditampilkan per nama.
- Analisis AI memberikan kategori utama, skor per nilai, status, penjelasan, dan saran.
- Perubahan disimpan otomatis sekitar 0,65 detik setelah selesai mengetik.
- Download seluruh kategori ke Excel (.xlsx).
- Data bersifat kolaboratif: semua pengguna melihat gabungan data yang sudah dihapus duplikasinya.

### 6.6 Dashboard Penilaian

| Item | Keterangan |
| --- | --- |
| Route | `/penilaian` dengan parameter `tab` dan `view` |
| View | `AssessmentWorkspacePage` → `AssessmentDashboardPage`, `ExecutiveDashboardPage`, `WorkloadPage`, `AvicennaWayReportPage`; sub-komponen di `pages/assessment/` |
| API | `GET /api/assessment/departments`, `GET /api/assessment/individuals?month=YYYY-MM`, `GET /api/assessment/reports?month=YYYY-MM`, `GET /api/assessment/report-details`, `PUT /api/assessment/weights`, `PUT /api/assessment/board-accuracy/{boardId}`, `PUT /api/assessment/notes`, `GET /api/avicenna-way/report`, `GET /api/dashboard/summary` |

Tab yang tersedia:

| Tab | Parameter | Isi |
| --- | --- | --- |
| Penilaian | `?view=department` (default) | Penilaian Departemen, Penilaian Individual, dan Raport Penilaian. |
| Eksekutif | `?tab=executive` | Ringkasan eksekutif, board teratas, dan task mendesak. |
| Workload | `?tab=workload` | Peta beban kerja per PIC dan status Sehat atau Overload. |
| Avicenna Way | `?tab=avicenna` | Laporan Avicenna Way per role dan anggota, termasuk tanggal yang belum diisi. |

Fitur penilaian:

- Penilaian Departemen dan Individual dengan filter bulan.
- Rating Ketelitian (1–5 bintang) per board, hanya dapat diubah admin.
- Catatan Penilaian per departemen dan per individu, hanya dapat diubah admin.
- Master Bobot Komponen (KPI, Ketepatan Waktu, Ketelitian, Avicenna Way) dengan validasi total 100%.
- Pratinjau dan cetak raport individual.

### 6.7 Master Data

| Item | Keterangan |
| --- | --- |
| Route | `/master?tab={id}` |
| View | `MasterDataPage` → `MasterDataTabs`, `MasterDataToolbar`, `MasterDataTable`, `MasterDataPagination`, `MasterDataModal`, `MasterBoardModal`; hook `useMasterData` |
| API | Lihat tabel di bawah |

| Tab | Endpoint | Tambah | Hapus | Keterangan |
| --- | --- | --- | --- | --- |
| Users | `/users` | Ya | Ya | Data pengguna, role, departemen, akses departemen tambahan. |
| Departments | `/departments` | Ya | Ya | Data departemen. |
| Roles | `/roles` | Ya | Ya | Jabatan dan departemen yang dapat dilihat. |
| WIG | `/kpis?compact=1` | Ya | Ya | Data WIG (KPI). |
| Board | `/boards?owned_only=1` | Ya | Ya | Program Kerja, dengan filter tanggal. Non-admin hanya melihat miliknya. |
| Task | `/tasks?paginate=1` | Tidak | Ya | Paginasi server-side (`page`, `per_page` maks. 100, `search`, `pic_id`, `department_id`, `date_from`, `date_to`, `sort_by`, `sort_dir`, `owned_only`). |
| Kategori Program | `/kategori-program-kerja` | Ya | Ya | Kategori Program Kerja. |
| Bobot Pekerjaan | `/task-weights` | Tidak | Tidak | Bobot per level. |
| Label | `/labels` | Ya | Ya | Nama dan class warna label. |

Tab aktif disimpan di URL sehingga tetap sama setelah refresh.

### 6.8 Meetings

| Item | Keterangan |
| --- | --- |
| Route | `/meetings` (tidak ditampilkan di menu) |
| View | `MeetingsPage` |
| API | `GET /api/meetings`, `POST/PUT/DELETE /api/meetings/{id}` |

Menampilkan daftar meeting beserta tanggal, deskripsi, dokumen, dan penanda catatan.

### 6.9 Komponen Global

| Komponen | API | Keterangan |
| --- | --- | --- |
| Login | `POST /api/auth/login`, `GET /api/auth/me` | Ditampilkan oleh `ClientLayout` jika belum ada token. |
| Notifikasi | `GET /api/notifications`, `PATCH /api/notifications/{id}/read`, `PATCH /api/notifications/all/read` | Hanya notifikasi milik pengguna login, maksimal 50 terbaru. |
| Export Timeline | `GET /api/export/users`, `GET /api/export/timeline-data` | Ekspor timeline pekerjaan per pegawai ke Excel. |

---

## 7. Hak Akses (RBAC) dan Visibilitas Departemen

### 7.1 Peran Admin

Pengguna dengan role bernama `admin` (tidak membedakan huruf besar-kecil):

- Melihat data seluruh departemen.
- Dapat mengubah bobot komponen penilaian, rating Ketelitian board, dan catatan penilaian.

### 7.2 Visibilitas Departemen Non-Admin

Logika berada di [DepartmentVisibility.php](backend/app/Support/DepartmentVisibility.php). Departemen yang dapat dilihat pengguna adalah gabungan dari:

1. Departemen yang diatur pada role pengguna (`role_department_views`, diatur di Master Data → Roles).
2. Departemen tambahan yang diatur langsung pada pengguna (`user_department_views`, diatur di Master Data → Users).
3. Jika keduanya kosong, hanya departemen pengguna sendiri.

Board dianggap terlihat jika departemen board termasuk dalam daftar tersebut, atau board terhubung ke WIG milik departemen tersebut.

### 7.3 Penerapan per Fitur

| Fitur | Pembatasan |
| --- | --- |
| Users, Departments, Boards, KPI, Tasks | Disaring berdasarkan visibilitas departemen. |
| Dashboard Penilaian | Disaring berdasarkan visibilitas departemen. Perubahan data penilaian hanya untuk admin (HTTP 403 untuk non-admin). |
| Laporan Avicenna Way | Disaring berdasarkan pengguna yang terlihat. |
| Lembar Avicenna Way | Kolaboratif, semua pengguna melihat data gabungan. |
| Detail task (`GET /api/tasks/{id}`) | Dibatasi pada task yang dapat diakses pengguna, termasuk sebagai kolaborator. |
| Notifikasi | Hanya milik pengguna login. |
| Master Data Board dan Task | Mendukung `owned_only=1` untuk menampilkan data milik pengguna. |

### 7.4 Pembatasan Request (Rate Limit)

| Nama | Dipakai pada |
| --- | --- |
| `throttle:auth` | Login dan register |
| `throttle:api` | Seluruh endpoint terautentikasi |
| `throttle:ai` | Analisis AI Avicenna Way |

---

## 8. Logika Penilaian

Logika berada di [AssessmentService.php](backend/app/Services/AssessmentService.php) dan konfigurasi di [penilaian_assesment.php](backend/config/penilaian_assesment.php).

### 8.1 Bobot Komponen Default

| Komponen | Key | Bobot Default |
| --- | --- | --- |
| KPI | `kpi` | 50% |
| Ketepatan Waktu | `punctuality` | 30% |
| Ketelitian | `accuracy` | 0% |
| Avicenna Way | `avicenna` | 20% |

Bobot dapat diubah admin melalui Master Bobot Komponen dan disimpan di tabel `assessment_settings` dengan key `component_weights`.

### 8.2 Rumus Nilai Akhir

$$
\text{Nilai Akhir} = \text{KPI} \times \frac{w_{kpi}}{100} + \text{Ketepatan} \times \frac{w_{punctuality}}{100} + \text{Ketelitian} \times \frac{w_{accuracy}}{100} + \text{Avicenna} \times \frac{w_{avicenna}}{100}
$$

### 8.3 Komponen Penilaian

| Komponen | Cara Perhitungan |
| --- | --- |
| KPI | Gabungan capaian WIG (70%) dan Program Kerja (30%). Poin task = (bobot prioritas × jumlah occurrence) ÷ total bobot prioritas board × bobot board. Bobot prioritas: low 1, medium 3, high 5. |
| Ketepatan Waktu | Persentase occurrence selesai pada atau sebelum target tanggal, dibanding seluruh occurrence yang memiliki target tanggal. |
| Ketelitian | Rata-rata bintang board yang seluruh task-nya selesai, dengan 1 bintang = 20 poin (maksimal 100). Default 5 bintang. |
| Avicenna Way | Kedisiplinan pengisian (70%) dan poin Perilaku Favorit (30%). Kedisiplinan = jumlah tanggal terisi ÷ tanggal yang seharusnya terisi. Nilai favorit maksimal 5 poin per kategori. |

Tanggal yang seharusnya terisi pada Avicenna Way dihitung dari hari kerja (Senin–Jumat) di antara tanggal terawal dan terakhir per kategori, tidak termasuk daftar hari libur.

---

## 9. Daftar Endpoint API

Semua endpoint diawali `/api`. Selain login dan register, semua endpoint membutuhkan token Sanctum.

### Autentikasi

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| POST | `/auth/register` | Registrasi |
| POST | `/auth/login` | Login, menghasilkan token |
| GET | `/auth/me` | Data pengguna login |

### Pekerjaan

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/tasks` | Parameter: `boardId`, `start_date`, `end_date`, `department_scope`, `compact`, `mode=assessment`, `paginate` |
| GET | `/tasks/my-jobs` | Task milik pengguna login |
| POST | `/tasks/reorder` | Simpan urutan banyak task dalam satu request |
| GET/POST/PUT/PATCH/DELETE | `/tasks`, `/tasks/{id}` | CRUD task |
| GET/POST | `/tasks/{id}/comments` | Komentar task |
| GET/POST/PUT/DELETE | `/boards`, `/boards/{id}` | Parameter index: `department_scope`, `mode=assessment`, `owned_only` |
| GET/POST/PUT/DELETE | `/kpis`, `/kpis/{id}` | Parameter index: `compact`, `department_scope`, `mode=assessment` |
| GET/POST/PUT/DELETE | `/checklists`, `/task-labels`, `/comments` | Resource pendukung task |

### Master Data

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET/POST/PUT/DELETE | `/users`, `/users/{id}` | Parameter index: `department_scope`, `mode=assessment` |
| GET | `/users/collaborators` | Seluruh pengguna untuk pilihan kolaborator |
| GET/POST/PUT/DELETE | `/departments`, `/roles`, `/labels`, `/kategori-program-kerja`, `/task-weights`, `/meetings` | CRUD master |

### Avicenna Way

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/avicenna-way` | Seluruh sheet kolaboratif |
| GET | `/avicenna-way/department-summary` | Ringkasan per departemen |
| GET | `/avicenna-way/report` | Laporan per role dan anggota |
| PUT | `/avicenna-way/{category}` | Simpan sheet kategori |
| POST | `/avicenna-way/{category}/analyze` | Analisis AI Gemini |

### Penilaian dan Dashboard

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/assessment/departments` | Penilaian departemen |
| GET | `/assessment/individuals?month=YYYY-MM` | Penilaian individual |
| GET | `/assessment/reports?month=YYYY-MM` | Raport penilaian |
| GET | `/assessment/report-details?scope=&target_id=&month=` | Detail raport |
| PUT | `/assessment/weights` | Ubah bobot komponen (admin) |
| PUT | `/assessment/board-accuracy/{boardId}` | Ubah rating Ketelitian (admin) |
| PUT | `/assessment/notes` | Ubah catatan penilaian (admin) |
| GET | `/dashboard/summary` | Ringkasan dashboard |

### Notifikasi dan Export

| Method | Endpoint | Keterangan |
| --- | --- | --- |
| GET | `/notifications` | Notifikasi pengguna login |
| PATCH | `/notifications/{id}/read` | Tandai dibaca. Gunakan `all` untuk semua |
| GET | `/export/users` | Daftar pegawai untuk export |
| GET | `/export/timeline-data` | Data timeline untuk Excel |

---

## 10. Struktur Database

### 10.1 Tabel Utama

| Tabel | Fungsi |
| --- | --- |
| `users` | Akun pengguna, departemen, dan role |
| `roles` | Jabatan |
| `departments` | Departemen |
| `role_department_views` | Departemen yang dapat dilihat per role |
| `user_department_views` | Departemen tambahan yang dapat dilihat per pengguna |
| `kpis` | WIG / KPI |
| `boards` | Program Kerja / board |
| `kategori_program_kerjas` | Kategori Program Kerja |
| `tasks` | Task, termasuk pengulangan dan status occurrence |
| `task_user` | Kolaborator task |
| `task_user_histories` | Histori perubahan status task |
| `task_labels`, `labels` | Label task |
| `checklists` | Checklist task |
| `comments` | Komentar task |
| `task_weights` | Bobot pekerjaan per level |
| `meetings` | Data meeting |
| `notifications` | Notifikasi |
| `avicenna_way_sheets` | Sheet Avicenna Way (kolom dan baris disimpan sebagai JSON) |
| `assessment_settings` | Pengaturan penilaian, misalnya bobot komponen |
| `assessment_board_accuracies` | Rating Ketelitian per board |
| `assessment_notes` | Catatan penilaian departemen dan individu |
| `personal_access_tokens` | Token Sanctum |
| `cache`, `cache_locks`, `sessions`, `jobs` | Tabel bawaan Laravel |

### 10.2 Jumlah Data (Pengecekan 9 Desember 2026)

| Tabel | Jumlah |
| --- | ---: |
| `task_user_histories` | 3.154 |
| `tasks` | 1.095 |
| `task_labels` | 241 |
| `personal_access_tokens` | 145 |
| `task_user` | 85 |
| `boards` | 68 |
| `avicenna_way_sheets` | 25 |
| `users` | 20 |
| `roles` | 17 |
| `kpis` | 12 |
| `labels` | 9 |
| `role_department_views` | 8 |
| `departments` | 4 |

Entri Avicenna Way unik saat pengecekan: Integritas 116, Profesional 97, Adaptif 57, Dedikatif 0, Sinergi 0. Tabel penilaian dan `user_department_views` ditambahkan setelah pengecekan ini.

> [!NOTE]
> Indeks performa ditambahkan melalui migrasi `2026_12_09_100000_add_performance_indexes.php` untuk tabel `tasks`, `boards`, `kpis`, `task_user_histories`, `comments`, `notifications`, dan `avicenna_way_sheets`.

---

## 11. Performa, Cache, dan Kesiapan Load Balancer

### Backend

| Mekanisme | Keterangan |
| --- | --- |
| `ResponseCache` | Cache respons dengan namespace berversi (`workspace`, `avicenna`, `master`). Kompatibel dengan driver `database`, `file`, dan `redis` tanpa `Cache::tags()`. |
| Invalidasi otomatis | Observer model `saved` dan `deleted` menaikkan versi namespace. Sinkronisasi pivot (kolaborator, label, akses departemen role) memanggil invalidasi secara eksplisit. |
| Mode payload ringkas | `compact=1` dan `mode=assessment` mengirim kolom yang dibutuhkan saja, tanpa histori dan komentar. |
| Paginasi server-side | Tersedia pada Master Data → Task (`paginate=1`). |
| Trust proxies | `trustProxies(at: '*')` untuk berjalan di belakang reverse proxy atau load balancer. |
| Middleware camelCase | Konversi key dengan memoization dan melewati key numerik. |

### Frontend

| Mekanisme | Keterangan |
| --- | --- |
| Cache sesi | `cachedGet()` dengan cache per `userId:roleId`, segar 5 detik, maksimal 30 detik, dan deduplikasi request yang sedang berjalan. |
| Pembersihan cache | Saat login, logout, dan setiap mutasi (POST/PUT/PATCH/DELETE) berhasil. |
| Zustand selector | `useShallow` dan selector atomik untuk mengurangi render ulang. |
| Status loading terpisah | `isBoardsLoading`, `isCardsLoading`, `isMyJobsLoading`. |
| Lazy loading | Setiap halaman dimuat sesuai kebutuhan dengan `React.lazy`. |

> [!IMPORTANT]
> Untuk produksi dengan lebih dari satu server aplikasi, gunakan `CACHE_STORE=redis` atau `database` bersama agar cache dan invalidasi konsisten di semua server.

---

## 12. Instalasi dan Menjalankan Aplikasi

### 12.1 Backend

```bash
cd backend
composer install
cp .env.example .env
php artisan key:generate
# Atur DB_CONNECTION, DB_DATABASE, DB_USERNAME, DB_PASSWORD, CACHE_STORE, GEMINI_API_KEY
php artisan migrate
php artisan serve --host=0.0.0.0 --port=8000
```

### 12.2 Frontend

```bash
cd frontend
npm install
# Atur VITE_API_URL, contoh: http://localhost:8000/api
npm run dev
```

Frontend berjalan di `http://localhost:5173`.

### 12.3 Build Produksi

```bash
cd frontend
npm run build
```

Perintah ini menjalankan `tsc -b`, `vite build`, lalu `node sync-dist.js` untuk menyalin hasil build ke `backend/public`.

### 12.4 Variabel Lingkungan Penting

| Variabel | Lokasi | Keterangan |
| --- | --- | --- |
| `DB_*` | `backend/.env` | Koneksi database |
| `CACHE_STORE` | `backend/.env` | `database` (default), `file`, atau `redis` |
| `GEMINI_API_KEY` | `backend/.env` | Kunci API Gemini untuk analisis Avicenna Way |
| `VITE_API_URL` | `frontend/.env` | Alamat API backend |

Akses dari perangkat lain melalui ngrok dijelaskan di [NGROK_SETUP.md](NGROK_SETUP.md).

---

## 13. Pengujian dan Validasi

| Perintah | Lokasi | Keterangan |
| --- | --- | --- |
| `php artisan test` | `backend/` | Menjalankan seluruh test PHPUnit |
| `php -l <file>` | `backend/` | Validasi syntax PHP |
| `npx oxlint` | `frontend/` | Lint frontend |
| `npm run build` | `frontend/` | Validasi TypeScript dan build |

Test yang tersedia di `backend/tests`:

- `AssessmentPayloadModeTest`
- `AssessmentServiceTest`
- `AvicennaWayControllerTest`
- `AvicennaWayDateOrderTest`
- `PerformanceCacheAndMiddlewareTest`
- `ExampleTest` (Unit dan Feature)

---

## 14. Catatan dan Rekomendasi Lanjutan

Hasil analisis 9 Desember 2026 yang belum seluruhnya ditindaklanjuti:

| Area | Temuan | Rekomendasi |
| --- | --- | --- |
| Avicenna Way | Semua grup tanggal langsung tampil dan terbuka. Data disimpan sebagai satu JSON per kategori sehingga dua pengguna yang menyimpan bersamaan dapat saling menimpa. | Tutup otomatis grup tanggal lama, tambah filter bulan dan pencarian, simpan per baris dengan ID tetap. |
| Avicenna Way | Kategori `Sinergi` berbeda dengan nama rubrik AI `Bersinergi`. Daftar hari libur ditulis langsung untuk tahun 2026. | Seragamkan nama kategori. Pindahkan hari libur ke tabel atau konfigurasi. |
| KPI | `GET /kpis` memuat struktur lengkap KPI → board → task. | Gunakan jumlah task per status dari query agregat. |
| Kanban | Kolom Done menampilkan seluruh task selesai. | Tampilkan bertahap, misalnya 20 kartu dengan tombol Muat lebih banyak. |
| Semua Pekerjaan | Seluruh task dimuat untuk menghitung ringkasan per PIC. | Hitung ringkasan di backend dan muat daftar task per bulan. |
| Histori dan Komentar | Ditampilkan tanpa batas. | Tambahkan paginasi. |

Riwayat perubahan per tanggal dicatat di file `PERUBAHAN_YYYY-MM-DD.md`, misalnya [PERUBAHAN_2026-12-11.md](PERUBAHAN_2026-12-11.md).
