import { createHash } from "node:crypto";
import { database, transaction } from "../config/db.js";
import { bodyObject, emailAddress, fail, integer, oneOf, string } from "../validation.js";

const selectOrder = `SELECT o.id, o.user_id, o.created_at, o.address, o.payment_method,
  coalesce(lines.subtotal, 0)::numeric(16,2) AS subtotal,
  CASE WHEN $1::integer IS NULL AND lines.subtotal IS NOT NULL THEN o.shipping ELSE 0 END AS shipping,
  (coalesce(lines.subtotal, 0) +
    CASE WHEN $1::integer IS NULL AND lines.subtotal IS NOT NULL THEN o.shipping ELSE 0 END)::numeric(16,2) AS total,
  lines.items
FROM orders o
JOIN LATERAL (
  SELECT sum(i.unit_price * i.quantity) FILTER (WHERE i.status <> 'cancelled') AS subtotal,
    jsonb_agg(jsonb_build_object('id', i.id, 'product_id', i.product_id, 'name', i.name,
      'quantity', i.quantity, 'unit_price', i.unit_price, 'status', i.status) ORDER BY i.id) AS items
  FROM order_items i WHERE i.order_id = o.id AND ($1::integer IS NULL OR i.seller_id = $1)
) lines ON lines.items IS NOT NULL`;

export async function getOrders(req, res) {
  const scope = oneOf(req.query.scope ?? "mine", ["mine", "seller", "admin"], "order scope");
  if (scope !== "mine" && req.user.role !== scope) fail(403, "You do not have permission to view these orders");
  const before = req.query.before ? integer(req.query.before, "order cursor") : null;
  const { rows } = await database().query(
    `${selectOrder}
     WHERE ($2::integer IS NULL OR o.user_id = $2) AND ($3::integer IS NULL OR o.id < $3)
     ORDER BY o.id DESC LIMIT 26`,
    [scope === "seller" ? req.user.id : null, scope === "mine" ? req.user.id : null, before],
  );
  res.json({ orders: rows.slice(0, 25), hasMore: rows.length > 25 });
}

export async function getOrderById(req, res) {
  const { rows: [order] } = await database().query(
    `${selectOrder} WHERE o.user_id = $2 AND o.id = $3`,
    [null, req.user.id, integer(req.params.id, "order")],
  );
  if (!order) fail(404, "Order not found");
  res.json({ order });
}

function checkoutItems(input) {
  if (!Array.isArray(input.items) || !input.items.length || input.items.length > 50) {
    fail(400, "Checkout requires 1 to 50 different products");
  }
  const items = input.items.map((item) => {
    const line = bodyObject(item);
    return { id: integer(line.product_id, "product"), quantity: integer(line.quantity, "quantity", 1, 100) };
  }).sort((a, b) => a.id - b.id);
  if (new Set(items.map((item) => item.id)).size !== items.length) fail(400, "Combine duplicate products before checkout");
  return items;
}

function checkoutAddress(input) {
  const details = bodyObject(input.address);
  const address = {
    name: string(details.name, "Recipient name", 100),
    email: emailAddress(details.email),
    phone: string(details.phone, "Phone", 30, 6),
    line: string(details.line, "Street address", 250),
    city: string(details.city, "City", 100),
    postal_code: string(details.postal_code, "Postal code", 20),
  };
  if (!/^\+?[0-9 ().-]{6,30}$/.test(address.phone) || address.phone.replace(/\D/g, "").length < 6) {
    fail(400, "Enter a valid phone number");
  }
  return address;
}

async function priceItems(db, items, lock = false) {
  const { rows: products } = await db.query(
    `SELECT p.id, p.name, p.price, p.stock, p.seller_id FROM products p JOIN users u ON u.id = p.seller_id
     WHERE p.id = ANY($1::integer[]) AND p.active AND u.active AND u.role IN ('seller', 'admin')
     ORDER BY p.id ${lock ? "FOR UPDATE OF p" : ""}`,
    [items.map((item) => item.id)],
  );
  if (products.length !== items.length) fail(409, "One or more products are unavailable");
  let subtotalPaise = 0;
  for (const [index, product] of products.entries()) {
    const { quantity } = items[index];
    if (product.stock < quantity) fail(409, `Insufficient stock for ${product.name}`);
    subtotalPaise += Number(product.price.replace(".", "")) * quantity;
  }

  const shipping = subtotalPaise > 100000 ? 0 : 99;
  return {
    items: products.map((product, index) => ({
      id: product.id, name: product.name, price: product.price, quantity: items[index].quantity,
    })),
    subtotal: (subtotalPaise / 100).toFixed(2),
    shipping,
    total: (subtotalPaise / 100 + shipping).toFixed(2),
  };
}

export async function quoteOrder(req, res) {
  res.json(await priceItems(database(), checkoutItems(bodyObject(req.body))));
}

export async function createOrder(req, res) {
  const key = req.get("Idempotency-Key");
  if (!key || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(key)) {
    fail(400, "A valid checkout key is required");
  }
  const input = bodyObject(req.body);
  const items = checkoutItems(input);
  const address = checkoutAddress(input);
  if (typeof input.expected_total !== "string" || !/^\d{1,14}\.\d{2}$/.test(input.expected_total)) {
    fail(400, "A confirmed order total is required");
  }
  const hash = createHash("sha256").update(JSON.stringify({ items, address })).digest("hex");
  const userId = req.user.id;
  const { order, replay } = await transaction(async (client) => {
    const { rowCount } = await client.query("SELECT id FROM users WHERE id = $1 AND active FOR NO KEY UPDATE", [userId]);
    if (!rowCount) fail(401, "Please sign in");
    const { rows: [previous] } = await client.query(
      `${selectOrder} WHERE o.user_id = $2 AND o.checkout_key = $3`, [null, userId, key],
    );
    if (previous) {
      const { rows: [saved] } = await client.query("SELECT request_hash FROM orders WHERE id = $1", [previous.id]);
      if (saved.request_hash !== hash) fail(409, "This checkout key was already used for different order details");
      return { order: previous, replay: true };
    }

    const quote = await priceItems(client, items, true);
    if (input.expected_total !== quote.total) fail(409, "Prices changed. Refresh your order summary.");

    const { rows: [created] } = await client.query(
      `INSERT INTO orders (user_id, checkout_key, request_hash, subtotal, shipping, address)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [userId, key, hash, quote.subtotal, quote.shipping, address],
    );
    await client.query(
      `INSERT INTO order_items (order_id, product_id, seller_id, name, quantity, unit_price)
       SELECT $1, p.id, p.seller_id, p.name, lines.quantity, p.price FROM products p
       JOIN unnest($2::integer[], $3::integer[]) AS lines(id, quantity) ON lines.id = p.id`,
      [created.id, items.map((item) => item.id), items.map((item) => item.quantity)],
    );
    await client.query(
      `UPDATE products p SET stock = stock - lines.quantity, version = version + 1
       FROM unnest($1::integer[], $2::integer[]) AS lines(id, quantity) WHERE p.id = lines.id`,
      [items.map((item) => item.id), items.map((item) => item.quantity)],
    );
    const { rows: [confirmed] } = await client.query(`${selectOrder} WHERE o.user_id = $2 AND o.id = $3`, [null, userId, created.id]);
    return { order: confirmed, replay: false };
  });
  res.status(replay ? 200 : 201).json({ order });
}

const transitions = { processing: ["shipped", "cancelled"], shipped: ["delivered"], delivered: [], cancelled: [] };

export async function updateOrderItem(req, res) {
  const orderId = integer(req.params.id, "order");
  const itemId = integer(req.params.itemId, "order item");
  const status = oneOf(bodyObject(req.body).status, Object.keys(transitions), "fulfillment status");
  const result = await transaction(async (client) => {
    const { rows: [item] } = await client.query(
      `SELECT * FROM order_items WHERE order_id = $1 AND id = $2 AND ($3::boolean OR seller_id = $4) FOR UPDATE`,
      [orderId, itemId, req.user.role === "admin", req.user.id],
    );
    if (!item) fail(404, "Order item not found");
    if (item.status === status) return item;
    if (!transitions[item.status].includes(status)) fail(409, "That fulfillment transition is unavailable");
    if (status === "cancelled") {
      await client.query("UPDATE products SET stock = stock + $1, version = version + 1 WHERE id = $2", [item.quantity, item.product_id]);
    }
    const { rows: [updated] } = await client.query("UPDATE order_items SET status = $1 WHERE id = $2 RETURNING *", [status, itemId]);
    return updated;
  });
  res.json({ item: result });
}
