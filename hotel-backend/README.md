# Hotel Nusantara: Backend API
Express + PostgreSQL + JWT. Frontend contoh ada di `public/`.

## Menjalankan
    npm install
    npm start        # http://localhost:3000  (user: demo@hotel.id / demo123, admin: admin@hotel.id / admin123)
    npm test         # uji API (PostgreSQL in-memory lewat PGlite)

Salin `.env.example` menjadi `.env` untuk mengisi variabel (dibaca otomatis).

Tanpa DATABASE_URL, server memakai PGlite (PostgreSQL yang berjalan di Node.js, data di folder .pglite).
Dengan DATABASE_URL, server memakai PostgreSQL sungguhan (Supabase, Neon, Render PostgreSQL, dll).
Tabel dan data awal dibuat otomatis saat server pertama kali jalan.

## Variabel lingkungan (lihat .env.example)
PORT, JWT_SECRET, DATABASE_URL, CLOUDINARY_URL (unggah gambar), SENTRY_DSN (pantau error),
CORS_ORIGINS (URL frontend, pisahkan koma), ALLOW_DEBUG_SENTRY=true (membuka /api/debug-sentry untuk uji Sentry).

## Endpoint
| Metode | Path | Keterangan |
|---|---|---|
| GET | /api/health | Cek server hidup |
| POST | /api/register | Daftar, mengembalikan token |
| POST | /api/login | Masuk, token berlaku 2 jam |
| GET | /api/me | Profil pengguna |
| GET | /api/rooms?search=&category=&guests=&in=&out=&page=&limit= | Daftar kamar: pencarian (ILIKE), filter, paginasi, ketersediaan. Respons {data, meta:{totalRows,totalPages,currentPage,limit}} |
| GET | /api/rooms/:id | Detail kamar |
| POST/PUT/DELETE | /api/rooms, /api/rooms/:id | CRUD kamar (admin) |
| POST | /api/rooms/:id/image | Unggah gambar ke cloud, field image, maks 2 MB, JPEG/PNG/WebP (admin) |
| GET | /api/bookings, /api/bookings/:id | Pemesanan milik pengguna |
| POST | /api/bookings | Buat pemesanan: {room, in, out, guests} |
| POST | /api/bookings/:id/pay | Bayar (simulasi): {method} |
| GET | /api/bookings/:id/qr | QR pembayaran (SVG) + nominal |
| POST | /api/bookings/:id/cancel | Batalkan (hanya yang belum dibayar) |
| GET | /api/admin/stats | Statistik dasbor (admin) |

Header: `Authorization: Bearer <token>`. Error: `{ "error": "pesan" }`.

## Deploy (Render)
Build command `npm install`, start command `npm start`. Isi environment: DATABASE_URL, JWT_SECRET, CLOUDINARY_URL,
SENTRY_DSN, CORS_ORIGINS. Workflow CD ada di `.github/workflows` (letakkan di root repo, secret RENDER_DEPLOY_HOOK).

## Catatan
Pembayaran masih simulasi. Kolom tanggal masih bertipe TEXT (YYYY-MM-DD). Belum ada rate limiting dan refresh token.
