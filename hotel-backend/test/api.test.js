const test = require("node:test");
const assert = require("node:assert/strict");
const { makeTestDb } = require("./helpers");
const { createApp } = require("../src/app");

let server, base, demo, db;
const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
async function call(path, method = "GET", body, token) {
  const r = await fetch(base + path, {
    method,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: "Bearer " + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { s: r.status, j: await r.json() };
}
const book = (room, token, extra = {}) =>
  call("/bookings", "POST", { room, in: day(10), out: day(11), guests: 1, ...extra }, token);

test.before(async () => {
  db = await makeTestDb();
  await new Promise((r) => { server = createApp(db, "test", { storage: { upload: async () => "https://cdn.test/kamar.jpg" } }).listen(0, r); });
  base = `http://localhost:${server.address().port}/api`;
  demo = (await call("/login", "POST", { email: "demo@hotel.id", password: "demo123" })).j.token;
});
test.after(async () => { server.close(); await db.close(); });

test("login: sandi salah ditolak, sandi benar mendapat token", async () => {
  assert.equal((await call("/login", "POST", { email: "demo@hotel.id", password: "x" })).s, 401);
  assert.ok(demo);
});

test("register: validasi, sukses, dan email ganda", async () => {
  assert.equal((await call("/register", "POST", { name: "A", email: "x", password: "1" })).s, 400);
  const ok = await call("/register", "POST", { name: "Budi", email: "budi@mail.com", password: "rahasia1" });
  assert.equal(ok.s, 201);
  assert.equal((await call("/register", "POST", { name: "Budi", email: "BUDI@mail.com", password: "rahasia1" })).s, 409);
});

test("endpoint pemesanan wajib login", async () => {
  assert.equal((await call("/bookings")).s, 401);
});

test("total dihitung server: 1 malam Standard + pajak 10%", async () => {
  const r = await book(1, demo);
  assert.equal(r.s, 201);
  assert.equal(r.j.total, 385000);
  assert.equal(r.j.st, "Menunggu Pembayaran");
});

test("validasi pemesanan: tanggal, masa lalu, kapasitas, kamar", async () => {
  assert.equal((await book(1, demo, { out: day(10) })).s, 400);
  assert.equal((await book(1, demo, { in: day(-3), out: day(-2) })).s, 400);
  assert.equal((await book(1, demo, { in: "bukan-tanggal" })).s, 400);
  assert.equal((await book(1, demo, { guests: 5 })).s, 400);
  assert.equal((await book(99, demo)).s, 400);
});

test("ketersediaan: stok Suite habis lalu dibatalkan membebaskan slot", async () => {
  const a = await book(4, demo, { in: day(30), out: day(32) });
  const b = await book(4, demo, { in: day(31), out: day(33) });
  assert.equal(a.s, 201);
  assert.equal(b.s, 201);
  assert.equal((await book(4, demo, { in: day(31), out: day(32) })).s, 409);
  assert.equal((await call(`/bookings/${a.j.id}/cancel`, "POST", null, demo)).j.st, "Dibatalkan");
  assert.equal((await book(4, demo, { in: day(31), out: day(32) })).s, 201);
});

test("pembayaran: metode valid, lunas, tidak bisa bayar/batal lagi", async () => {
  const b = (await book(2, demo)).j;
  assert.equal((await call(`/bookings/${b.id}/pay`, "POST", { method: "Bitcoin" }, demo)).s, 400);
  const paid = await call(`/bookings/${b.id}/pay`, "POST", { method: "QRIS" }, demo);
  assert.equal(paid.j.st, "Lunas");
  assert.equal((await call(`/bookings/${b.id}/pay`, "POST", { method: "QRIS" }, demo)).s, 400);
  assert.equal((await call(`/bookings/${b.id}/cancel`, "POST", null, demo)).s, 400);
});

test("pengguna lain tidak bisa mengakses pemesanan orang lain", async () => {
  const b = (await book(1, demo)).j;
  const other = (await call("/register", "POST", { name: "Citra", email: "citra@mail.com", password: "rahasia1" })).j.token;
  assert.equal((await call(`/bookings/${b.id}`, "GET", null, other)).s, 404);
  assert.equal((await call(`/bookings/${b.id}/pay`, "POST", { method: "QRIS" }, other)).s, 404);
  assert.equal((await call("/bookings", "GET", null, other)).j.length, 0);
});

test("daftar kamar menampilkan ketersediaan per tanggal", async () => {
  const r = await call(`/rooms?in=${day(60)}&out=${day(61)}`);
  assert.equal(r.j.data.length, 4);
  assert.equal(r.j.data.find((x) => x.name === "Suite").available, 2);
});

test("QR pembayaran memuat SVG dan nominal sesuai total", async () => {
  const b = (await book(1, demo)).j;
  const q = await call(`/bookings/${b.id}/qr`, "GET", null, demo);
  assert.equal(q.s, 200);
  assert.ok(q.j.svg.includes("<svg"));
  assert.equal(q.j.amount, b.total);
  await call(`/bookings/${b.id}/pay`, "POST", { method: "QRIS" }, demo);
  assert.equal((await call(`/bookings/${b.id}/qr`, "GET", null, demo)).s, 400);
});

test("data kasur tampil di daftar kamar dan pemesanan", async () => {
  const rooms = (await call("/rooms")).j.data;
  assert.equal(rooms.find((r) => r.name === "Deluxe").bed_type, "1 King Bed");
  const b = (await book(2, demo)).j;
  assert.equal(b.bed, "1 King Bed");
  assert.equal(b.bedSize, "180 x 200 cm");
});

let adm;
const adminToken = async () =>
  adm || (adm = (await call("/login", "POST", { email: "admin@hotel.id", password: "admin123" })).j.token);

async function uploadImage(id, token, bytes, type) {
  const fd = new FormData();
  fd.append("image", new Blob([bytes], { type }), "foto");
  const r = await fetch(`${base}/rooms/${id}/image`, { method: "POST", headers: { Authorization: "Bearer " + token }, body: fd });
  return { s: r.status, j: await r.json() };
}
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

test("daftar kamar: pencarian, filter kategori, dan paginasi", async () => {
  const p2 = (await call("/rooms?limit=2&page=2")).j;
  assert.equal(p2.data.length, 2);
  assert.deepEqual([p2.meta.totalRows, p2.meta.totalPages, p2.meta.currentPage], [4, 2, 2]);
  assert.equal((await call("/rooms?search=SUITE")).j.data.length, 1);
  assert.equal((await call("/rooms?search=%25")).j.data.length, 0);
  assert.equal((await call("/rooms?category=premium")).j.data.length, 2);
});

test("CRUD kamar hanya untuk admin", async () => {
  const adm = await adminToken();
  const body = { name: "Presidential", price: 2500000, capacity: 4, stock: 1, bed_type: "2 King Bed", bed_size: "2 x (180 x 200 cm)", category: "Suite" };
  assert.equal((await call("/rooms", "POST", body)).s, 401);
  assert.equal((await call("/rooms", "POST", body, demo)).s, 403);
  assert.equal((await call("/rooms", "POST", { ...body, price: -5 }, adm)).s, 400);
  const c = await call("/rooms", "POST", body, adm);
  assert.equal(c.s, 201);
  const id = c.j.id;
  assert.equal((await call(`/rooms/${id}`, "PUT", { price: 2600000 }, adm)).j.price, 2600000);
  assert.equal((await call(`/rooms/${id}`, "PUT", {}, adm)).s, 400);
  assert.equal((await call("/rooms/1", "DELETE", null, adm)).s, 409);
  assert.equal((await call(`/rooms/${id}`, "DELETE", null, adm)).s, 200);
  assert.equal((await call(`/rooms/${id}`)).s, 404);
});

test("unggah gambar: validasi ukuran, tipe, isi berkas, dan hak akses", async () => {
  const adm = await adminToken();
  const ok = await uploadImage(1, adm, PNG, "image/png");
  assert.equal(ok.s, 200);
  assert.equal(ok.j.image_url, "https://cdn.test/kamar.jpg");
  assert.equal((await uploadImage(1, adm, Buffer.from("bukan gambar"), "image/png")).s, 415);
  assert.equal((await uploadImage(1, adm, PNG, "text/plain")).s, 415);
  const big = Buffer.concat([PNG, Buffer.alloc(2 * 1024 * 1024)]);
  assert.equal((await uploadImage(1, adm, big, "image/png")).s, 413);
  assert.equal((await uploadImage(999, adm, PNG, "image/png")).s, 404);
  assert.equal((await uploadImage(1, demo, PNG, "image/png")).s, 403);
});

test("statistik dasbor: hanya admin, angka dari database", async () => {
  assert.equal((await call("/admin/stats", "GET", null, demo)).s, 403);
  const s = (await call("/admin/stats", "GET", null, await adminToken())).j;
  assert.ok(s.totalBookings > 0);
  assert.ok(s.revenue > 0);
  assert.ok(s.byStatus["Lunas"] >= 1);
});

test("endpoint uji Sentry tertutup kecuali diaktifkan", async () => {
  assert.equal((await call("/debug-sentry")).s, 404);
  process.env.ALLOW_DEBUG_SENTRY = "true";
  assert.equal((await call("/debug-sentry")).s, 500);
  delete process.env.ALLOW_DEBUG_SENTRY;
});

test("id tidak valid dijawab 404, bukan error server", async () => {
  assert.equal((await call("/rooms/abc")).s, 404);
  assert.equal((await call("/bookings/abc", "GET", null, demo)).s, 404);
});
