require("./instrument");
const { openDb } = require("./db");
const { createApp } = require("./app");

const port = process.env.PORT || 3000;
openDb()
  .then((db) => {
    console.log("Database:", db.kind);
    createApp(db).listen(port, () => console.log(`Buka http://localhost:${port}`));
  })
  .catch((e) => {
    console.error("Gagal memulai server:", e);
    process.exit(1);
  });
