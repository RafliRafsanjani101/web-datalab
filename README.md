# DataLab – E‑Modul Pengolahan dan Pemrosesan Data (Informatika Fase E)

Aplikasi web dengan login **guru/admin** dan **siswa**, database SQLite, materi + exit ticket otomatis, Lab Data, proyek kelompok, dan rekap nilai.

## Menjalankan
Butuh **Node.js 22.13 atau lebih baru** (database memakai `node:sqlite` bawaan Node, tanpa kompilasi). Di Windows/PowerShell, isi variabel dengan `$env:ADMIN_PASS="..."` lalu `npm start`.
```bash
npm install
cp .env.example .env      # lalu isi JWT_SECRET dan ADMIN_PASS
# Linux/macOS:  export $(grep -v '^#' .env | xargs)   |  Windows: set variabel lewat PowerShell/terminal
npm start                 # buka http://localhost:3000
npm test                  # uji alur utama
```
Tanpa `.env`, akun guru awal: `guru` / `guru12345` — **ganti segera** lewat menu Akun. Saat `NODE_ENV=production`, `JWT_SECRET` wajib diisi.

## Mode Kelas (ala Google Classroom)
Guru membuat kelas (kode 6 karakter) → siswa bergabung dengan kode → guru memposting **materi** (dengan lampiran file) atau **tugas** (tenggat, lampiran) → siswa mengumpulkan jawaban/file → guru menilai + umpan balik. Tab **Progres Siswa** (guru) menampilkan grafik aktivitas kelas dan tabel per siswa; tab **Aktivitas Saya** (siswa) menampilkan grafik keaktifan 14 hari, streak, ketepatan waktu, dan nilai. Keaktifan dihitung dari membaca materi, mengumpulkan tugas, dan mengerjakan kuis. Lampiran maks 5 MB (pdf, docx, pptx, xlsx, csv, txt, png, jpg, zip) disimpan di folder `uploads/` dan hanya bisa diunduh anggota kelas yang berhak. Cadangkan `datalab.db` **dan** `uploads/`.

### Materi pada modul
Menu **Kelola Modul** (guru) memungkinkan mengunggah PDF/PPT/dll. dan tautan langsung ke tiap modul; siswa melihatnya sebagai **Bahan belajar** di menu **Modul & Kuis**.

### Kode referral & lampiran
Setiap kelas mendapat kode acak unik; guru dapat **menyalin tautan gabung** (`/?kode=XXXXXX` mengisi kode otomatis), **membuat kode baru**, **menutup/membuka pendaftaran**, dan **mengeluarkan siswa**; siswa dapat keluar sendiri. Materi/tugas dapat memuat hingga 10 lampiran (maks 10 MB/file; pdf, doc/docx, ppt/pptx, xls/xlsx, odt/ods/odp, rtf, csv, txt, md, gambar, mp3, mp4, zip) dan satu tautan https (untuk file besar/video).

## Struktur
```
datalab/
├── server.js            # Express, header keamanan, pemasangan rute
├── db.js                # Skema SQLite + seed (akun guru, 4 modul, 8 soal)
├── seed.js              # Isi materi awal (mudah diedit)
├── middleware/auth.js   # JWT cookie httpOnly, cek peran, pembatas percobaan login
├── routes/auth.js       # register, login, logout, me, ganti password
├── routes/siswa.js      # modul, kirim jawaban (dinilai di server), proyek, info
├── routes/kelas.js      # kelas, materi/tugas, file, pengumpulan, nilai, progres, keaktifan
├── routes/guru.js       # rekap, reset/hapus siswa, CRUD modul & soal, pengumuman, CSV
├── public/              # index.html, css/style.css, js/api.js, js/app.js
├── test.js              # uji otomatis
└── .env.example
```

## Fungsi utama
| Peran | Fungsi |
|---|---|
| Siswa | daftar/masuk, baca modul, exit ticket (kunci jawaban tak dikirim ke browser), ulang kuis, proyek kelompok, nilai, ganti password |
| Guru | **Lab Data** (tabel & grafik otomatis dari data siswa; kosong sampai ada siswa; khusus guru), dasbor rekap, unduh CSV, lihat proyek, reset password & hapus siswa, tambah/ubah/hapus modul dan soal, pengumuman |

## API ringkas
`POST /api/auth/{register,login,logout}` · `GET /api/auth/me` · `GET /api/modul[/:id]` · `POST /api/modul/:id/jawab` · `GET|PUT /api/proyek` · `GET /api/guru/siswa` · `GET /api/guru/rekap.csv` · `/api/guru/modul…` · `/api/guru/soal/:id` · `PUT /api/guru/info`

## Catatan produksi
Pasang di belakang HTTPS (cookie `secure` aktif di production), cadangkan file `datalab.db`, dan pembatas login bersifat in‑memory (reset saat server restart).
