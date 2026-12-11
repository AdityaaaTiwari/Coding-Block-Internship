import { Router } from "express";
import { database, transaction } from "../config/db.js";
import authenticate, { allowRoles, userFields } from "../middleware/authMiddleware.js";
import { catalogFields, catalogJoin, visibleProduct } from "../controllers/productController.js";
import { bodyObject, emailAddress, fail, integer, oneOf, string } from "../validation.js";

const router = Router();
const admin = [authenticate, allowRoles("admin")];

router.get("/categories", async (_req, res) => {
  const { rows } = await database().query("SELECT id, name FROM categories ORDER BY name");
  res.json({ categories: rows });
});

router.post("/categories", admin, async (req, res) => {
  const name = string(bodyObject(req.body).name, "Category", 80);
  const { rows: [category] } = await database().query("INSERT INTO categories (name) VALUES ($1) RETURNING id, name", [name]);
  res.status(201).json({ category });
});

router.put("/categories/:id", admin, async (req, res) => {
  const name = string(bodyObject(req.body).name, "Category", 80);
  const { rows: [category] } = await database().query("UPDATE categories SET name = $1 WHERE id = $2 RETURNING id, name",
    [name, integer(req.params.id, "category")]);
  if (!category) fail(404, "Category not found");
  res.json({ category });
});

router.delete("/categories/:id", admin, async (req, res) => {
  const { rowCount } = await database().query("DELETE FROM categories WHERE id = $1", [integer(req.params.id, "category")]);
  if (!rowCount) fail(404, "Category not found");
  res.sendStatus(204);
});

router.get("/wishlist", authenticate, async (req, res) => {
  const { rows } = await database().query(
    `SELECT ${catalogFields} FROM wishlist w JOIN products p ON p.id = w.product_id ${catalogJoin}
     WHERE w.user_id = $1 AND ${visibleProduct} ORDER BY p.id DESC`, [req.user.id],
  );
  res.json({ products: rows });
});

router.put("/wishlist/:id", authenticate, async (req, res) => {
  const id = integer(req.params.id, "product");
  const { rows: [product] } = await database().query(
    `WITH saved AS (
       INSERT INTO wishlist (user_id, product_id)
       SELECT $1, p.id FROM products p ${catalogJoin} WHERE p.id = $2 AND ${visibleProduct}
       ON CONFLICT DO NOTHING
     )
     SELECT ${catalogFields} FROM products p ${catalogJoin} WHERE p.id = $2 AND ${visibleProduct}`,
    [req.user.id, id],
  );
  if (!product) fail(404, "Product not found");
  res.json({ product });
});

router.delete("/wishlist/:id", authenticate, async (req, res) => {
  await database().query("DELETE FROM wishlist WHERE user_id = $1 AND product_id = $2", [req.user.id, integer(req.params.id, "product")]);
  res.sendStatus(204);
});

router.get("/users", admin, async (req, res) => {
  const before = req.query.before ? integer(req.query.before, "user cursor") : null;
  const { rows } = await database().query(
    `SELECT ${userFields} FROM users WHERE ($1::integer IS NULL OR id < $1) ORDER BY id DESC LIMIT 51`, [before],
  );
  res.json({ users: rows.slice(0, 50), hasMore: rows.length > 50 });
});

router.patch("/users/:id", admin, async (req, res) => {
  const id = integer(req.params.id, "user");
  const { role, active } = bodyObject(req.body);
  oneOf(role, ["customer", "seller", "admin"], "role");
  if (typeof active !== "boolean") fail(400, "Active must be a boolean");
  if (id === req.user.id) fail(409, "You cannot change your own role or account access");
  const user = await transaction(async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(880202)");
    const { rowCount } = await client.query(
      "SELECT id FROM users WHERE id = $1 AND active AND role = 'admin'", [req.user.id],
    );
    if (!rowCount) fail(403, "Administrator access is required");
    const { rows: [updated] } = await client.query(
      `UPDATE users SET role = $1, active = $2 WHERE id = $3 RETURNING ${userFields}`, [role, active, id],
    );
    if (!updated) fail(404, "User not found");
    if (!active) await client.query("DELETE FROM sessions WHERE user_id = $1", [id]);
    return updated;
  });
  res.json({ user });
});

router.post("/newsletter", async (req, res) => {
  const email = emailAddress(bodyObject(req.body).email);
  await database().query("INSERT INTO newsletter_subscribers (email) VALUES ($1) ON CONFLICT DO NOTHING", [email]);
  res.sendStatus(204);
});

router.get("/seller/stats", authenticate, allowRoles("seller"), async (req, res) => {
  const { rows: [stats] } = await database().query(
    `SELECT (SELECT count(*)::integer FROM products WHERE active AND seller_id = $1) AS products,
       count(DISTINCT order_id) FILTER (WHERE status IN ('processing', 'shipped'))::integer AS open_orders,
       coalesce(sum(unit_price * quantity) FILTER (WHERE status = 'delivered'), 0) AS delivered_value
     FROM order_items WHERE seller_id = $1`, [req.user.id],
  );
  res.json(stats);
});

export default router;
