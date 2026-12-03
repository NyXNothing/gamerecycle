import app from "./app.js";
import { env } from "./Config/env.js";
import { pool } from "./Config/database.js";

const server = app.listen(env.port, () => {
  console.log(`GameRecycle API berjalan di http://localhost:${env.port}  (biaya admin ${env.adminFeePercent}%)`);
});

// Matikan dengan rapi saat Docker menghentikan container.
const shutdown = () => {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
