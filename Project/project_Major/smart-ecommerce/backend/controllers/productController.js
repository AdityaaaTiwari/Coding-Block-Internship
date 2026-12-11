import { database } from "../config/db.js";
import { bodyObject, fail, integer, oneOf, string } from "../validation.js";

export const catalogFields = `p.id, p.seller_id, p.category_id, c.name AS category, p.name,
  p.brand, p.description, p.image, p.price, p.stock, p.version`;
export const catalogJoin = `JOIN categories c ON c.id = p.category_id
  JOIN users u ON u.id = p.seller_id`;
export const visibleProduct = "p.active AND u.active AND u.role IN ('seller', 'admin')";

const sorting = {
  newest: "p.id DESC",
  price_asc: "p.price ASC, p.id DESC",
  price_desc: "p.price DESC, p.id DESC",
  name: "p.name ASC, p.id DESC",
};

export async function getProducts(req, res) {
  const search = string(req.query.q ?? "", "Search", 100, 0);
  const category = req.query.category ? integer(req.query.category, "category") : null;
  const sort = oneOf(req.query.sort ?? "newest", Object.keys(sorting), "sort order");
  const limit = integer(req.query.limit ?? 24, "limit", 1, 100);
  const page = integer(req.query.page ?? 1, "page", 1, 100000);
  const { rows } = await database().query(
    `SELECT ${catalogFields} FROM products p ${catalogJoin}
     WHERE ${visibleProduct} AND ($1::integer IS NULL OR p.category_id = $1)
       AND ($2 = '' OR strpos(lower(p.name || ' ' || p.brand || ' ' || p.description), lower($2)) > 0)
     ORDER BY ${sorting[sort]} LIMIT $3 OFFSET $4`,
    [category, search, limit + 1, (page - 1) * limit],
  );
  res.json({ products: rows.slice(0, limit), hasMore: rows.length > limit });
}

export async function getProductById(req, res) {
  const { rows: [product] } = await database().query(
    `SELECT ${catalogFields} FROM products p ${catalogJoin} WHERE p.id = $1 AND ${visibleProduct}`,
    [integer(req.params.id, "product")],
  );
  if (!product) fail(404, "Product not found");
  res.json({ product });
}

export async function managedProducts(req, res) {
  const { rows } = await database().query(
    `SELECT ${catalogFields} FROM products p ${catalogJoin}
     WHERE p.active AND ($1::boolean OR p.seller_id = $2) ORDER BY p.id DESC`,
    [req.user.role === "admin", req.user.id],
  );
  res.json({ products: rows });
}

function productValues(body) {
  const fields = bodyObject(body);
  const price = String(fields.price ?? "");
  if (!/^\d{1,8}(\.\d{1,2})?$/.test(price) || Number(price) <= 0) fail(400, "Enter a positive price with up to two decimal places");
  let image = null;
  if (fields.image) {
    image = string(fields.image, "Image URL", 2048);
    let url;
    try { url = new URL(image); } catch { fail(400, "Enter a valid HTTPS image URL"); }
    if (url.protocol !== "https:" || url.username || url.password) fail(400, "Enter a valid HTTPS image URL");
  }
  return [
    string(fields.name, "Product name", 150),
    integer(fields.category_id, "category"),
    string(fields.brand ?? "", "Brand", 100, 0),
    price,
    integer(fields.stock, "stock", 0, 1000000),
    string(fields.description ?? "", "Description", 5000, 0),
    image,
  ];
}

export async function addProduct(req, res) {
  const { rows: [product] } = await database().query(
    `INSERT INTO products (name, category_id, brand, price, stock, description, image, seller_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *`, [...productValues(req.body), req.user.id],
  );
  res.status(201).json({ product });
}

export async function updateProduct(req, res) {
  const { rows: [product] } = await database().query(
    `UPDATE products SET name = $1, category_id = $2, brand = $3, price = $4, stock = $5,
       description = $6, image = $7, version = version + 1
     WHERE id = $8 AND active AND ($9::boolean OR seller_id = $10) AND version = $11 RETURNING *`,
    [...productValues(req.body), integer(req.params.id, "product"), req.user.role === "admin",
      req.user.id, integer(req.body.version, "product version")],
  );
  if (!product) {
    const { rowCount } = await database().query(
      "SELECT id FROM products WHERE id = $1 AND active AND ($2::boolean OR seller_id = $3)",
      [integer(req.params.id, "product"), req.user.role === "admin", req.user.id],
    );
    if (rowCount) fail(409, "Inventory changed. Reload this product before editing it again.");
    fail(404, "Product not found");
  }
  res.json({ product });
}

export async function deleteProduct(req, res) {
  const { rowCount } = await database().query(
    "UPDATE products SET active = false WHERE id = $1 AND active AND ($2::boolean OR seller_id = $3)",
    [integer(req.params.id, "product"), req.user.role === "admin", req.user.id],
  );
  if (!rowCount) fail(404, "Product not found");
  res.sendStatus(204);
}
