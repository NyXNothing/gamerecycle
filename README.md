# GameRecycle

Marketplace kaset game & konsol antar gamer, dengan sistem rekomendasi berbasis dataset `game_dataset.csv` (1000 game).

- **Frontend**: React 19 + Vite + Tailwind v4, struktur **Atomic Design** (Atoms → Molecules → Organisms → Templates → Pages), bilingual **Indonesia / English**
- **Backend**: Node.js (Express 5) + **MySQL 8**, dijalankan lewat **Docker**
- **Data game**: diambil dari **RAWG API** (judul, genre, rating, platform, cover); `game_dataset.csv` hanya sebagai cadangan
- **Tampilan**: mode terang dan **mode gelap**
- **Peran**: Admin dan User (user yang membuka toko otomatis bisa berjualan)

## Menjalankan

Butuh Docker dan Node.js 20+.

```bash
# 1. Database + API (otomatis membuat tabel, mengisi katalog game, dan akun Admin pertama)
cp .env.example .env     # WAJIB isi: JWT_SECRET, DB_PASSWORD, DB_ROOT_PASSWORD, ADMIN_EMAIL, ADMIN_PASSWORD
docker compose up --build

# 2. Frontend (terminal lain)
cd frontend
npm install
npm run dev              # buka http://localhost:5173
```

API berjalan di `http://localhost:4000`. Cek: `http://localhost:4000/api/health`.

### Akun Admin

Admin pertama dibuat otomatis dari `ADMIN_EMAIL` dan `ADMIN_PASSWORD` di `.env` (sekali saja, tidak pernah ditimpa). Login di `/login`, lalu buka Panel Admin dari menu profil. Pengguna biasa mendaftar sendiri di `/register`.

### Data contoh (hanya untuk development / tes)

Isi `SEED_DEMO=true` di `.env` untuk membuat toko dan barang contoh beserta akun `budi@gamerecycle.test`, `sari@gamerecycle.test`, `dimas@gamerecycle.test` (kata sandi `Password123!`) dan `admin@gamerecycle.test` (`Admin123!`). **Jangan aktifkan di situs yang dipublish**, karena kata sandinya diketahui umum. Smoke test (`npm test`) membutuhkan mode ini pada database kosong.

Reset total database: `docker compose down -v`. Nilai `DB_*` di `.env` hanya dibaca saat database **pertama kali dibuat**; mengubahnya sesudah itu butuh `down -v` (data ikut terhapus).

**Pindah dari versi PostgreSQL?** Database sekarang MySQL dan formatnya berbeda, jadi mulai dari nol: `docker compose down -v` lalu `docker compose up -d --build`.

### Sebelum publish

- Ganti `JWT_SECRET`, `DB_PASSWORD`, `DB_ROOT_PASSWORD`, `ADMIN_PASSWORD` dengan nilai acak yang kuat; biarkan `SEED_DEMO=false`.
- Isi `SMTP_*` supaya fitur **lupa kata sandi** benar-benar mengirim email (lihat bagian Email di bawah).
- Isi `FRONTEND_URL` dengan domain frontend sebenarnya (untuk CORS), dan `VITE_API_URL` jika API berada di domain berbeda.
- Pasang HTTPS lewat reverse proxy (Nginx/Caddy) dan jangan membuka port database ke internet.
- Checkout masih **simulasi** (pesanan langsung berstatus dibayar). Hubungkan payment gateway sebelum menerima transaksi sungguhan; tanpa itu, teks "ini simulasi" di halaman checkout sebaiknya tetap dipertahankan.

## Struktur

```
gamerecycle/
├── docker-compose.yml           # db (MySQL) + api
├── backend/
│   ├── Dockerfile
│   ├── tests/api.smoke.test.js  # npm test (butuh API berjalan)
│   └── src/
│       ├── server.js, app.js
│       ├── Config/              # env, koneksi database
│       ├── Database/            # schema.sql, seed.js, importRawg.js, importCovers.js
│       ├── Data/                # game_dataset.csv
│       ├── Middlewares/         # authenticate, authorize, rateLimiter, upload, validate, errorHandler
│       ├── Routes/              # daftar endpoint per bagian
│       ├── Controllers/         # logika tiap endpoint
│       ├── Services/            # recommendation, pricing, queries
│       ├── Validators/          # skema validasi input (zod)
│       └── Utils/
└── frontend/src/
    ├── Components/
    │   ├── Atoms/               # Button, Input, Badge, Card, ...
    │   ├── Molecules/           # FormField, SearchBar, GameCover, Pagination, ...
    │   ├── Organisms/           # Navbar, GameCard, ListingForm, CartItemRow, ...
    │   └── Templates/           # StoreTemplate, AuthTemplate, DashboardTemplate, ProtectedRoute
    ├── Pages/                   # Auth, Store, Seller, Admin, Error
    ├── Contexts/                # Auth, Language, Cart, Wishlist, Toast
    ├── Services/                # pemanggil API
    ├── Hooks/                   # useFetch, useDebounce
    ├── Data/translations.js     # semua teks ID & EN
    └── router.jsx
```

## Fitur per peran

**Pengunjung / User**: katalog game (cari, filter genre/platform/rating/harga, urutkan), detail game + daftar penjual, marketplace kaset & konsol, wishlist, keranjang, checkout simulasi (tanpa pembayaran nyata), riwayat pesanan, konfirmasi barang diterima.

**User yang membuka toko**: pasang barang dengan **foto (maks 4)**, judul, deskripsi, harga, stok, kondisi; ubah/hapus barang; lihat pesanan masuk dan tandai dikirim; ringkasan pendapatan (penjualan, biaya admin, bersih).

**Admin**: dasbor pendapatan, **cek kelayakan barang** (setujui / tolak + alasan), tambah/ubah/hapus **kaset game terbaru** (dengan cover) dan **jenis konsol terbaru** (dengan foto bentuk konsol: tambah, ganti, atau hapus), suspend/aktifkan pengguna. Foto konsol tampil di marketplace (pilih berdasarkan konsol), di form penjual, dan sebagai gambar pengganti untuk barang konsol yang tidak punya foto sendiri.

Barang baru berstatus `pending` dan baru tampil di marketplace setelah disetujui Admin. Mengubah harga/stok tidak perlu cek ulang; mengubah judul, deskripsi, foto, atau identitas barang akan dicek ulang.

### Data game dari RAWG

Katalog game (judul, genre, rating, jumlah ulasan, tahun rilis, metacritic, durasi main, platform, tipe single/multiplayer, ESRB, dan cover) diambil dari [RAWG](https://rawg.io/apidocs).

- **Pertama kali jalan**: jika `RAWG_API_KEY` diisi, `RAWG_IMPORT_COUNT` game terpopuler (default 2000, 40 game per request) diambil otomatis. Jika key kosong atau RAWG gagal, katalog diisi dari `game_dataset.csv` (1000 game).
- **Menambah / memperbarui kapan saja** (aman diulang):
  ```bash
  docker compose exec api node src/Database/importRawg.js --count=5000
  docker compose exec api node src/Database/importRawg.js --count=300 --details=300   # sekalian ambil deskripsi
  ```
  `--details=N` mengambil deskripsi N game (1 request per game, jadi lebih lambat). Game yang sudah ada diperbarui rating dan ulasannya; harga acuan dan cover yang diunggah Admin tidak ditimpa. Game yang namanya kembar (mis. dua game bernama "Prey") otomatis diberi tahun rilis: "Prey (2006)".
- **Harga acuan**: RAWG tidak punya harga, jadi `reference_price` diperkirakan dari rating, metacritic, dan tahun rilis (`Services/pricing.js`). Harga jual ditentukan penjual.
- **Cover**: gambar dipakai langsung dari server RAWG (tidak diunduh), dan footer memuat tautan atribusi ke RAWG di setiap halaman, sesuai syarat mereka. Jika gambar gagal dimuat, kartu kembali ke cover kaset buatan. Admin bisa mengunggah cover sendiri per game.
- **Game dari CSV yang belum punya cover**: `docker compose exec api node src/Database/importCovers.js --dry-run --limit=20`, lalu tanpa `--dry-run` untuk menyimpan.

> **Sebelum situs dibuka untuk umum**, pastikan paket RAWG-mu mengizinkan penggunaan komersial dan penyimpanan salinan data di database sendiri (lihat rawg.io/apidocs dan rawg.io/tos_api, atau tanyakan ke api@rawg.io). Saya belum memverifikasi syarat penyimpanan data tersebut.

### Email (lupa kata sandi)

Pengguna yang lupa kata sandi meminta tautan di `/forgot-password`. Server membuat token acak (hanya hash-nya yang disimpan), berlaku **60 menit**, **sekali pakai**, dan hanya tautan terbaru yang berlaku. Setelah kata sandi diganti, semua sesi login lama otomatis keluar. Jawaban server selalu sama untuk email terdaftar maupun tidak, supaya akun orang lain tidak bisa ditebak. Email dikirim dalam bahasa yang sedang dipilih pengguna.

Isi di `.env`. Contoh **Gmail**: aktifkan verifikasi 2 langkah di akun Google, buat **App Password** (16 huruf), lalu:
```
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_USER=emailmu@gmail.com
SMTP_PASS=<App Password, bukan kata sandi Gmail biasa>
```
Layanan lain (Brevo, Resend, Mailgun, dll.) juga bisa; pakai host, port, user, dan password SMTP dari layanan itu. Untuk situs yang ramai gunakan layanan email transaksional, karena Gmail dibatasi jumlah kirim hariannya. Tanpa `SMTP_HOST`, email tidak terkirim; untuk development set `MAIL_LOG_LINKS=true` agar tautan reset dicetak di log server (`docker compose logs api`). Pastikan `FRONTEND_URL` berisi domain situsmu karena dipakai membentuk tautan di email.

### Foto: ukuran dan jumlah

Maksimal **4 MB per foto** (JPG/PNG/WEBP) dan **4 foto per barang**. Di form pasang barang, tombol **Tambah Foto** menambah foto ke daftar (tidak mengganti); saat mengubah barang, foto lama bisa dipertahankan atau dibuang satu per satu. Foto yang terlalu besar ditolak langsung di browser dan dicek ulang di server. Jika memakai Nginx di depan API, atur `client_max_body_size 20m;`.

### Aksesoris

Menu **Aksesoris** menjual stik, headset, charger & dock, kartu memori, kabel, case, dan lainnya. Penjual memilih jenis barang "Aksesoris", jenis aksesoris, dan platform yang cocok (atau **Universal** untuk semua platform). Aksesoris universal ikut muncul saat pembeli memfilter platform tertentu. Seperti barang lain, aksesoris diperiksa Admin sebelum tampil.

### Mode gelap

Tombol bulan/matahari ada di menu atas, panel Admin/Penjual, dan halaman login. Pertama kali mengikuti pengaturan perangkat, setelah itu pilihan pengguna diingat. Warna diatur lewat variabel di `frontend/src/App.css`.

## Sistem pendapatan

Pendapatan platform = **biaya admin 5%** (ubah lewat `ADMIN_FEE_PERCENT`), dipotong dari hasil penjualan penjual. Pembeli membayar sesuai harga yang tertera. Tiap baris pesanan menyimpan `admin_fee` dan `seller_earning` sebagai catatan tetap, jadi perubahan persentase di kemudian hari tidak mengubah riwayat.

## Sistem rekomendasi

File: `backend/src/Services/recommendation.js`. Content-based, tanpa library tambahan.

- **Berdasarkan dataset**: kemiripan genre (35%), platform (20%), rating (20%), harga (15%), tipe game (10%).
- **Berdasarkan perilaku**: profil selera dari wishlist, keranjang, pembelian, dan riwayat game yang dilihat.
- **Gabungan**: di halaman detail game, skor = 70% mirip game yang sedang dilihat + 30% cocok selera pengguna. Beranda "Untukmu" memakai profil selera; tamu/pengguna baru melihat game terpopuler (rating yang dikoreksi jumlah voter). Game yang sudah dibeli/di-wishlist tidak direkomendasikan lagi. Setiap hasil membawa alasan singkat ("Genre sama", dll).

> Dataset **tidak punya kolom harga**, jadi `reference_price` diperkirakan dari rating, metacritic, dan tahun rilis (`Services/pricing.js`). Harga sebenarnya ditentukan penjual.

## Rate limiter & endpoint cek

Semua request ke `/api` dibatasi (per user jika login, per IP jika tamu). Saat terlampaui, API menjawab `429` dengan `RATE_LIMITED` dan `retry_after`; header `RateLimit-*` dikirim di setiap response.

| Batas | Nilai |
|---|---|
| Umum (semua endpoint, per IP) | 300 / menit |
| Minta email lupa kata sandi | 5 / 15 menit |
| Login & register | 10 percobaan gagal / 15 menit |
| Aksi tulis (POST/PUT/PATCH/DELETE) | 40 / menit |
| Upload foto | 10 / menit |
| Checkout | 5 / menit |

- `GET /api/health` — status API & database (dipakai healthcheck Docker)
- `GET /api/limit-status` — sisa jatah request pemanggil

Hitungan limiter disimpan di memori (cukup untuk satu instance API). Jika API dijalankan di banyak server, ganti store-nya dengan Redis.

## Endpoint utama

| Bagian | Endpoint |
|---|---|
| Auth | `POST /auth/register`, `/auth/login`, `/auth/forgot-password`, `/auth/reset-password`, `GET /auth/me` |
| Katalog | `GET /games`, `/games/filters`, `/games/:id`, `/games/:id/recommendations`, `/recommendations/for-you`, `/platforms`, `/settings` |
| Marketplace | `GET /listings`, `/listings/:id`, `/stores/:id` |
| Pembeli | `/wishlist`, `/cart`, `POST /orders/checkout`, `GET /orders`, `PATCH /orders/items/:id/received`, `/my-store` |
| Penjual | `GET/POST /seller/listings`, `PUT/DELETE /seller/listings/:id`, `GET /seller/orders`, `PATCH /seller/orders/items/:id/ship`, `GET /seller/summary` |
| Admin | `GET /admin/stats`, `/admin/listings`, `PATCH /admin/listings/:id/review`, `/admin/users`, `/admin/platforms`, `/admin/games` |

Semua nama field di API memakai `snake_case`. Error selalu berbentuk `{ "error": { "code", "message", "details?" } }`; frontend menerjemahkan `code` ke ID/EN.

## Keamanan yang sudah ada

Password di-hash (bcrypt), JWT dicek ke database tiap request (user yang disuspend langsung kehilangan akses), semua query SQL berparameter, validasi input (zod), upload foto dicek tipe dan isi file (bukan hanya ekstensi) dengan batas 4 MB, token reset kata sandi di-hash dan sekali pakai, sesi lama dibatalkan setelah ganti kata sandi, header keamanan (helmet), stok dikunci saat checkout (`FOR UPDATE`) agar stok terakhir tidak terjual ganda.

## Pengembangan lanjutan yang disarankan

Pembayaran nyata (Midtrans/Xendit) dan pencairan dana penjual, notifikasi email, chat pembeli–penjual, ulasan toko, penyimpanan foto di object storage (S3), Redis untuk rate limiter, dan HTTPS lewat reverse proxy.
