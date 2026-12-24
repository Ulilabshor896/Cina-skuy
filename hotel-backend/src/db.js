const bcrypt = require("bcryptjs");

// id, nama, harga, kapasitas, stok, jenis kasur, ukuran kasur, kategori, deskripsi
const ROOMS = [
  [1, "Standard", 350000, 2, 5, "1 Queen Bed", "160 x 200 cm", "Ekonomi", "AC, WiFi gratis"],
  [2, "Deluxe", 550000, 2, 4, "1 King Bed", "180 x 200 cm", "Premium", "Pemandangan kota, bathtub, sarapan"],
  [3, "Family", 750000, 4, 2, "2 Queen Bed", "2 x (160 x 200 cm)", "Keluarga", "2 kamar tidur, ruang keluarga"],
  [4, "Suite", 950000, 3, 2, "1 King Bed + Sofa Bed", "180 x 200 cm", "Premium", "Ruang tamu, balkon, akses lounge"],
];

const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'user',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE TABLE IF NOT EXISTS rooms (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    price INTEGER NOT NULL,
    capacity INTEGER NOT NULL,
    stock INTEGER NOT NULL,
    bed_type TEXT NOT NULL DEFAULT '',
    bed_size TEXT NOT NULL DEFAULT '',
    category TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    image_url TEXT NOT NULL DEFAULT ''
  );
  CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id),
    room_id INTEGER NOT NULL REFERENCES rooms(id),
    check_in TEXT NOT NULL,
    check_out TEXT NOT NULL,
    nights INTEGER NOT NULL,
    guests INTEGER NOT NULL,
    total INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'Menunggu Pembayaran',
    method TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
  );
  CREATE INDEX IF NOT EXISTS idx_bookings_room ON bookings(room_id, check_in, check_out);
`;

// Dengan DATABASE_URL: PostgreSQL sungguhan (Supabase, Neon, Render, dll).
// Tanpa DATABASE_URL: PGlite (PostgreSQL berjalan lokal di Node.js) agar bisa dicoba tanpa memasang PostgreSQL.
async function openDb({ url = process.env.DATABASE_URL, dir = process.env.PGLITE_DIR || "./.pglite" } = {}) {
  let q, tx, exec, close;
  if (url) {
    const { Pool } = require("pg");
    const local = /localhost|127\.0\.0\.1/.test(url);
    const pool = new Pool({ connectionString: url, ssl: local ? false : { rejectUnauthorized: false } });
    pool.on("error", (e) => console.error("Koneksi database error:", e.message));
    q = (sql, p) => pool.query(sql, p);
    exec = (sql) => pool.query(sql);
    tx = async (fn) => {
      const c = await pool.connect();
      try {
        await c.query("BEGIN");
        const r = await fn({ query: (sql, p) => c.query(sql, p) });
        await c.query("COMMIT");
        return r;
      } catch (e) {
        await c.query("ROLLBACK");
        throw e;
      } finally {
        c.release();
      }
    };
    close = () => pool.end();
  } else {
    const { PGlite } = await import("@electric-sql/pglite");
    const pg = new PGlite(dir);
    await pg.waitReady;
    q = (sql, p) => pg.query(sql, p);
    exec = (sql) => pg.exec(sql);
    tx = (fn) => pg.transaction((t) => fn({ query: (sql, p) => t.query(sql, p) }));
    close = () => pg.close();
  }
  await exec(SCHEMA);
  for (const r of ROOMS) {
    await q(
      "INSERT INTO rooms (id, name, price, capacity, stock, bed_type, bed_size, category, description) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT (id) DO NOTHING",
      r
    );
  }
  // id kamar awal diisi manual, jadi urutan SERIAL harus disusulkan agar kamar baru tidak bentrok
  await q("SELECT setval(pg_get_serial_sequence('rooms', 'id'), (SELECT MAX(id) FROM rooms))");
  const seed = (name, email, pw, role) =>
    q("INSERT INTO users (name, email, password_hash, role) VALUES ($1,$2,$3,$4) ON CONFLICT (email) DO NOTHING", [
      name, email, bcrypt.hashSync(pw, 10), role,
    ]);
  await seed("Tamu Demo", "demo@hotel.id", "demo123", "user");
  await seed("Admin Hotel", "admin@hotel.id", "admin123", "admin");
  return { q, tx, close, kind: url ? "PostgreSQL (DATABASE_URL)" : "PGlite lokal" };
}

module.exports = { openDb };
