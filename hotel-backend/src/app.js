const express = require("express");
const path = require("path");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const QRCode = require("qrcode");
const multer = require("multer");
const cors = require("cors");
const { defaultStorage } = require("./storage");

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const PENDING = "Menunggu Pembayaran";
const PAID = "Lunas";
const CANCELED = "Dibatalkan";
const METHODS = [
  "Transfer Bank (BCA)",
  "Transfer Bank (Mandiri)",
  "Transfer Bank (BNI)",
  "Transfer Bank (BRI)",
  "QRIS (BCA mobile)",
  "QRIS (Livin' by Mandiri)",
  "QRIS (BRImo)",
  "QRIS (GoPay)",
  "QRIS (OVO)",
  "QRIS (DANA)",
  "QRIS (ShopeePay)",
  "Tunai di Hotel",
];
const nights = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
const validDate = (s) => typeof s === "string" && DATE_RE.test(s) && !Number.isNaN(Date.parse(s));
const intId = (v) => (/^\d{1,9}$/.test(String(v)) ? Number(v) : null);
const escLike = (s) => s.replace(/[\\%_]/g, (c) => "\\" + c);
const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

function parseRoom(body, partial = false) {
  const b = body || {};
  const out = {};
  const errors = [];
  const str = (k, label, min, max) => {
    if (b[k] === undefined) { if (!partial) errors.push(`${label} wajib diisi`); return; }
    const v = String(b[k]).trim();
    if (v.length < min || v.length > max) errors.push(`${label} harus ${min}-${max} karakter`);
    else out[k] = v;
  };
  const int = (k, label, min, max) => {
    if (b[k] === undefined) { if (!partial) errors.push(`${label} wajib diisi`); return; }
    if (!Number.isInteger(b[k]) || b[k] < min || b[k] > max) errors.push(`${label} harus bilangan bulat ${min}-${max}`);
    else out[k] = b[k];
  };
  str("name", "Nama", 3, 50);
  int("price", "Harga", 1, 100000000);
  int("capacity", "Kapasitas", 1, 10);
  int("stock", "Stok", 0, 1000);
  str("bed_type", "Jenis kasur", 3, 60);
  str("bed_size", "Ukuran kasur", 3, 60);
  str("category", "Kategori", 3, 30);
  if (b.description !== undefined) {
    const v = String(b.description).trim();
    if (v.length > 300) errors.push("Deskripsi maksimal 300 karakter");
    else out.description = v;
  }
  return { out, error: errors[0] };
}

const isImage = (b) =>
  (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) ||
  (b.length > 8 && b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) ||
  (b.length > 12 && b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP");

function createApp(db, secret = process.env.JWT_SECRET || "ganti-rahasia-ini", { storage = defaultStorage() } = {}) {
  const { q, tx } = db;
  const app = express();
  app.use(cors({ origin: (process.env.CORS_ORIGINS || "http://localhost:5173,http://localhost:3000").split(",") }));
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "..", "public")));

  const fail = (res, code, msg) => res.status(code).json({ error: msg });
  const session = (u) => ({
    token: jwt.sign({ sub: u.id }, secret, { expiresIn: "2h" }),
    user: { name: u.name, email: u.email, role: u.role },
  });
  const codeOf = (id) => "HN" + String(id).padStart(6, "0");

  const BOOKING_SQL =
    "SELECT b.id, b.check_in, b.check_out, b.nights, b.guests, b.total, b.status, b.method, r.name AS room, r.bed_type, r.bed_size " +
    "FROM bookings b JOIN rooms r ON r.id = b.room_id";
  const shape = (b, email) => ({
    id: b.id, u: email, code: codeOf(b.id), room: b.room, bed: b.bed_type, bedSize: b.bed_size,
    in: b.check_in, out: b.check_out, n: b.nights, g: b.guests, total: b.total, st: b.status, m: b.method || "",
  });
  const getBooking = async (id, userId, run = q) =>
    (await run(BOOKING_SQL + " WHERE b.id = $1 AND b.user_id = $2", [id, userId])).rows[0];
  const used = async (roomId, ci, co, run = q) =>
    (await run(
      "SELECT COUNT(*)::int AS c FROM bookings WHERE room_id = $1 AND status <> $2 AND check_in < $3 AND check_out > $4",
      [roomId, CANCELED, co, ci]
    )).rows[0].c;
  const roomById = async (id) => (await q(`SELECT ${ROOM_COLS} FROM rooms WHERE id = $1`, [id])).rows[0];

  const auth = wrap(async (req, res, next) => {
    let sub;
    try {
      sub = jwt.verify((req.headers.authorization || "").replace("Bearer ", ""), secret).sub;
    } catch {
      return fail(res, 401, "Sesi berakhir, silakan login ulang");
    }
    const u = (await q("SELECT * FROM users WHERE id = $1", [sub])).rows[0];
    if (!u) return fail(res, 401, "Sesi berakhir, silakan login ulang");
    req.user = u;
    next();
  });
  const adminOnly = (req, res, next) => (req.user.role === "admin" ? next() : fail(res, 403, "Hanya admin yang boleh mengakses"));

  app.get("/api/health", (req, res) => res.json({ status: "ok" }));

  // ---- Auth ----
  app.post("/api/register", wrap(async (req, res) => {
    const { name = "", email = "", password = "" } = req.body || {};
    const em = String(email).trim().toLowerCase();
    if (String(name).trim().length < 3 || !/^\S+@\S+\.\S+$/.test(em) || String(password).length < 6)
      return fail(res, 400, "Isi nama (min 3), email valid, dan sandi minimal 6 karakter");
    if ((await q("SELECT 1 FROM users WHERE email = $1", [em])).rows[0]) return fail(res, 409, "Email sudah terdaftar");
    try {
      const u = (await q("INSERT INTO users (name, email, password_hash) VALUES ($1,$2,$3) RETURNING *",
        [String(name).trim(), em, bcrypt.hashSync(String(password), 10)])).rows[0];
      res.status(201).json(session(u));
    } catch (e) {
      if (e.code === "23505") return fail(res, 409, "Email sudah terdaftar");
      throw e;
    }
  }));

  app.post("/api/login", wrap(async (req, res) => {
    const { email = "", password = "" } = req.body || {};
    const u = (await q("SELECT * FROM users WHERE email = $1", [String(email).trim().toLowerCase()])).rows[0];
    if (!u || !bcrypt.compareSync(String(password), u.password_hash)) return fail(res, 401, "Email atau kata sandi salah");
    res.json(session(u));
  }));

  app.get("/api/me", auth, (req, res) => res.json({ name: req.user.name, email: req.user.email, role: req.user.role }));

  // ---- Kamar (CRUD, pencarian, filter, paginasi, unggah gambar) ----
  // GET /api/rooms?search=&category=&guests=&in=&out=&page=&limit=
  app.get("/api/rooms", wrap(async (req, res) => {
    const { in: ci, out: co, guests } = req.query;
    const search = String(req.query.search || "").trim();
    const category = String(req.query.category || "").trim();
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);
    const args = [Number(guests) || 1];
    const add = (v) => { args.push(v); return "$" + args.length; };
    const where = ["capacity >= $1"];
    if (search) {
      const p = add(`%${escLike(search)}%`);
      where.push(`(name ILIKE ${p} OR description ILIKE ${p} OR bed_type ILIKE ${p})`);
    }
    if (category) where.push(`LOWER(category) = LOWER(${add(category)})`);
    const w = where.join(" AND ");
    const totalRows = (await q(`SELECT COUNT(*)::int AS c FROM rooms WHERE ${w}`, [...args])).rows[0].c;
    const offset = (page - 1) * limit; // Offset = (Page - 1) x Limit
    const rows = (await q(
      `SELECT ${ROOM_COLS} FROM rooms WHERE ${w} ORDER BY price, id LIMIT ${add(limit)} OFFSET ${add(offset)}`, args
    )).rows;
    const withDates = validDate(ci) && validDate(co) && nights(ci, co) > 0;
    const data = await Promise.all(rows.map(async (r) => ({ ...r, available: withDates ? r.stock - (await used(r.id, ci, co)) : r.stock })));
    res.json({ data, meta: { totalRows, totalPages: Math.max(Math.ceil(totalRows / limit), 1), currentPage: page, limit } });
  }));

  app.get("/api/rooms/:id", wrap(async (req, res) => {
    const id = intId(req.params.id);
    const r = id && (await roomById(id));
    if (!r) return fail(res, 404, "Kamar tidak ditemukan");
    res.json(r);
  }));

  app.post("/api/rooms", auth, adminOnly, wrap(async (req, res) => {
    const { out, error } = parseRoom(req.body);
    if (error) return fail(res, 400, error);
    const keys = Object.keys(out);
    const r = await q(
      `INSERT INTO rooms (${keys.join(", ")}) VALUES (${keys.map((_, i) => "$" + (i + 1)).join(", ")}) RETURNING ${ROOM_COLS}`,
      keys.map((k) => out[k])
    );
    res.status(201).json(r.rows[0]);
  }));

  app.put("/api/rooms/:id", auth, adminOnly, wrap(async (req, res) => {
    const id = intId(req.params.id);
    if (!id || !(await roomById(id))) return fail(res, 404, "Kamar tidak ditemukan");
    const { out, error } = parseRoom(req.body, true);
    if (error) return fail(res, 400, error);
    const keys = Object.keys(out);
    if (!keys.length) return fail(res, 400, "Tidak ada data yang diubah");
    const r = await q(
      `UPDATE rooms SET ${keys.map((k, i) => `${k} = $${i + 1}`).join(", ")} WHERE id = $${keys.length + 1} RETURNING ${ROOM_COLS}`,
      [...keys.map((k) => out[k]), id]
    );
    res.json(r.rows[0]);
  }));

  app.delete("/api/rooms/:id", auth, adminOnly, wrap(async (req, res) => {
    const id = intId(req.params.id);
    if (!id || !(await roomById(id))) return fail(res, 404, "Kamar tidak ditemukan");
    if ((await q("SELECT 1 FROM bookings WHERE room_id = $1 LIMIT 1", [id])).rows[0])
      return fail(res, 409, "Kamar sudah memiliki pemesanan, tidak bisa dihapus");
    await q("DELETE FROM rooms WHERE id = $1", [id]);
    res.json({ message: "Kamar dihapus" });
  }));

  // Unggah gambar: ditampung di RAM (memory buffer), divalidasi, lalu dikirim ke cloud storage
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 2 * 1024 * 1024, files: 1 }, // maksimal 2 MB
    fileFilter: (req, file, cb) =>
      ALLOWED_MIME.includes(file.mimetype) ? cb(null, true) : cb(Object.assign(new Error("tipe"), { code: "BAD_MIME" })),
  });
  function receiveImage(req, res, next) {
    upload.single("image")(req, res, (err) => {
      if (!err) return next();
      if (err.code === "LIMIT_FILE_SIZE") return fail(res, 413, "Ukuran gambar maksimal 2 MB");
      if (err.code === "BAD_MIME") return fail(res, 415, "Hanya JPEG, PNG, atau WebP yang diperbolehkan");
      next(err);
    });
  }
  app.post("/api/rooms/:id/image", auth, adminOnly, receiveImage, wrap(async (req, res) => {
    const id = intId(req.params.id);
    if (!id || !(await roomById(id))) return fail(res, 404, "Kamar tidak ditemukan");
    if (!req.file) return fail(res, 400, "File gambar wajib dikirim (field: image)");
    if (!isImage(req.file.buffer)) return fail(res, 415, "Isi berkas bukan gambar yang valid");
    const url = await storage.upload(req.file.buffer, req.file.mimetype);
    await q("UPDATE rooms SET image_url = $1 WHERE id = $2", [url, id]);
    res.json(await roomById(id));
  }));

  // ---- Pemesanan ----
  app.get("/api/bookings", auth, wrap(async (req, res) => {
    const rows = (await q(BOOKING_SQL + " WHERE b.user_id = $1 ORDER BY b.id", [req.user.id])).rows;
    res.json(rows.map((b) => shape(b, req.user.email)));
  }));

  app.get("/api/bookings/:id", auth, wrap(async (req, res) => {
    const id = intId(req.params.id);
    const b = id && (await getBooking(id, req.user.id));
    if (!b) return fail(res, 404, "Pemesanan tidak ditemukan");
    res.json(shape(b, req.user.email));
  }));

  app.post("/api/bookings", auth, wrap(async (req, res) => {
    const { room, in: ci, out: co, guests } = req.body || {};
    const roomId = intId(room);
    const r = roomId && (await roomById(roomId));
    if (!r) return fail(res, 400, "Kamar tidak ditemukan");
    if (!validDate(ci) || !validDate(co)) return fail(res, 400, "Format tanggal harus YYYY-MM-DD");
    if (ci < new Date().toISOString().slice(0, 10)) return fail(res, 400, "Tanggal check-in tidak boleh di masa lalu");
    const n = nights(ci, co);
    if (!(n > 0)) return fail(res, 400, "Tanggal check-out harus setelah check-in");
    if (!Number.isInteger(guests) || guests < 1 || guests > r.capacity)
      return fail(res, 400, "Jumlah tamu melebihi kapasitas kamar");
    const b = await tx(async (t) => {
      // Kunci baris kamar agar dua pemesan bersamaan tidak sama-sama lolos cek stok
      const room = (await t.query("SELECT id, price, stock FROM rooms WHERE id = $1 FOR UPDATE", [roomId])).rows[0];
      if ((await used(room.id, ci, co, t.query)) >= room.stock) return null;
      const id = (await t.query(
        "INSERT INTO bookings (user_id, room_id, check_in, check_out, nights, guests, total) VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id",
        [req.user.id, room.id, ci, co, n, guests, Math.round(room.price * n * 1.1)]
      )).rows[0].id;
      return getBooking(id, req.user.id, t.query);
    });
    if (!b) return fail(res, 409, "Kamar tidak tersedia pada tanggal tersebut");
    res.status(201).json(shape(b, req.user.email));
  }));

  app.post("/api/bookings/:id/pay", auth, wrap(async (req, res) => {
    const id = intId(req.params.id);
    const b = id && (await getBooking(id, req.user.id));
    if (!b) return fail(res, 404, "Pemesanan tidak ditemukan");
    if (b.status !== PENDING) return fail(res, 400, "Pemesanan tidak bisa dibayar");
    const method = (req.body || {}).method;
    if (!METHODS.includes(method)) return fail(res, 400, "Metode pembayaran tidak valid");
    const done = await q("UPDATE bookings SET status = $1, method = $2 WHERE id = $3 AND status = $4 RETURNING id", [PAID, method, id, PENDING]); // simulasi
    if (!done.rows.length) return fail(res, 400, "Pemesanan tidak bisa dibayar");
    res.json(shape(await getBooking(id, req.user.id), req.user.email));
  }));

  // QR pembayaran (simulasi): isi QR memuat kode pemesanan dan nominal
  app.get("/api/bookings/:id/qr", auth, wrap(async (req, res) => {
    const id = intId(req.params.id);
    const b = id && (await getBooking(id, req.user.id));
    if (!b) return fail(res, 404, "Pemesanan tidak ditemukan");
    if (b.status !== PENDING) return fail(res, 400, "Pemesanan tidak menunggu pembayaran");
    const payload = `HOTELNUSANTARA|${codeOf(b.id)}|${b.total}`;
    const svg = await QRCode.toString(payload, { type: "svg", margin: 1, width: 220 });
    res.json({ code: codeOf(b.id), amount: b.total, payload, svg });
  }));

  app.post("/api/bookings/:id/cancel", auth, wrap(async (req, res) => {
    const id = intId(req.params.id);
    const b = id && (await getBooking(id, req.user.id));
    if (!b) return fail(res, 404, "Pemesanan tidak ditemukan");
    const done = await q("UPDATE bookings SET status = $1 WHERE id = $2 AND status = $3 RETURNING id", [CANCELED, id, PENDING]);
    if (!done.rows.length) return fail(res, 400, "Hanya pemesanan yang belum dibayar yang bisa dibatalkan");
    res.json(shape(await getBooking(id, req.user.id), req.user.email));
  }));

  // ---- Dasbor admin: agregasi dari database ----
  app.get("/api/admin/stats", auth, adminOnly, wrap(async (req, res) => {
    const t = (await q(
      `SELECT COUNT(*)::int AS "totalBookings", COALESCE(SUM(CASE WHEN status = $1 THEN total END), 0)::float8 AS revenue FROM bookings`, [PAID]
    )).rows[0];
    const byStatus = {};
    (await q("SELECT status, COUNT(*)::int AS c FROM bookings GROUP BY status")).rows.forEach((r) => { byStatus[r.status] = r.c; });
    const topRooms = (await q(
      "SELECT r.name AS room, COUNT(*)::int AS bookings FROM bookings b JOIN rooms r ON r.id = b.room_id WHERE b.status <> $1 GROUP BY r.id, r.name ORDER BY bookings DESC, r.id LIMIT 5", [CANCELED]
    )).rows;
    res.json({
      ...t, byStatus, topRooms,
      totalUsers: (await q("SELECT COUNT(*)::int AS c FROM users")).rows[0].c,
      totalRooms: (await q("SELECT COUNT(*)::int AS c FROM rooms")).rows[0].c,
    });
  }));

  // Endpoint uji Sentry (hanya aktif jika ALLOW_DEBUG_SENTRY=true)
  app.get("/api/debug-sentry", (req, res) => {
    if (process.env.ALLOW_DEBUG_SENTRY !== "true") return fail(res, 404, "Tidak ditemukan");
    throw new Error("Tes Sentry dari backend hotel");
  });
  if (process.env.SENTRY_DSN) require("@sentry/node").setupExpressErrorHandler(app);

  app.use((err, req, res, next) => { // eslint-disable-line no-unused-vars
    if (err.type === "entity.parse.failed") return fail(res, 400, "JSON tidak valid");
    if (err.status) return fail(res, err.status, err.message);
    console.error(err);
    fail(res, 500, "Kesalahan server");
  });
  return app;
}

module.exports = { createApp };
