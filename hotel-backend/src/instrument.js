// Harus di-require paling awal: memuat .env dan menyalakan Sentry sebelum modul lain.
require("dotenv").config();
if (process.env.SENTRY_DSN) {
  require("@sentry/node").init({ dsn: process.env.SENTRY_DSN, environment: process.env.NODE_ENV || "development" });
}
