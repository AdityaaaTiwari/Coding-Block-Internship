import express from "express";
import cors from "cors";
import { database } from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import productRoutes from "./routes/productRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import marketplaceRoutes from "./routes/marketplaceRoutes.js";

const app = express();
app.disable("x-powered-by");

const allowedOrigins = new Set((process.env.CORS_ORIGINS ?? "").split(",").map((origin) => origin.trim()).filter(Boolean));
for (const candidate of [process.env.VERCEL_URL, process.env.VERCEL_BRANCH_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL]) {
  if (candidate) allowedOrigins.add(`https://${candidate}`);
}
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
  allowedOrigins.add("http://localhost:4173");
  allowedOrigins.add("http://127.0.0.1:4173");
}

app.use("/api", (req, res, next) => {
  res.set("X-Content-Type-Options", "nosniff");
  if (req.headers.origin && !allowedOrigins.has(req.headers.origin)) {
    return res.status(403).json({ message: "Origin is not allowed" });
  }
  if (req.get("Sec-Fetch-Site") === "cross-site" && !["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    return res.status(403).json({ message: "Cross-site requests are not allowed" });
  }
  next();
});
app.use("/api", cors({ origin: (origin, done) => done(null, allowedOrigins.has(origin)), credentials: true }));
app.use("/api", express.json({ limit: "48kb" }));

app.get("/api/health", async (_req, res) => {
  res.set("Cache-Control", "no-store");
  try {
    await database().query("SELECT 1 FROM marketplace_migrations LIMIT 1");
    res.json({ status: "ok" });
  } catch (error) {
    console.error("PostgreSQL readiness check failed", error.code ?? error.name);
    res.status(503).json({ message: "Database or schema unavailable" });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api", marketplaceRoutes);

app.use((_req, res) => res.status(404).json({ message: "Endpoint not found" }));
app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error.code === "23505") return res.status(409).json({ message: "This value already exists" });
  if (error.code === "23503") return res.status(409).json({ message: "This category is in use or no longer exists" });
  if (error.type === "entity.parse.failed") return res.status(400).json({ message: "Invalid JSON" });
  if (error.type === "entity.too.large") return res.status(413).json({ message: "Request is too large" });
  if (Number.isInteger(error.status) && error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ message: error.message });
  }
  console.error("Request failed", error.code ?? error.name);
  res.status(500).json({ message: "Unable to complete the request" });
});

export default app;
