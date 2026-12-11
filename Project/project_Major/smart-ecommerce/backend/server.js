import app from "./app.js";
import { jwtSecret } from "./middleware/authMiddleware.js";
import { database, pool } from "./config/db.js";

jwtSecret();
database();
const port = Number(process.env.PORT ?? 5000);
const server = app.listen(port, process.env.HOST ?? "127.0.0.1", () => {
  console.log(`Marketplace API listening on port ${server.address().port}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => server.close(() => pool.end()));
}
