import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import pg from "pg";

const testUrl = process.env.TEST_DATABASE_URL;
const password = "local-test-password";

test("marketplace HTTP API with PostgreSQL", { skip: !testUrl && "Set TEST_DATABASE_URL to a direct connection for a test database" }, async (t) => {
  const schema = `bazaar_test_${randomUUID().replaceAll("-", "")}`;
  const adminPool = new pg.Pool({ connectionString: testUrl });
  const url = new URL(testUrl);
  url.searchParams.set("options", `-c search_path=${schema}`);
  process.env.DATABASE_URL = url.href;
  process.env.JWT_SECRET = randomUUID() + randomUUID();
  const { pool } = await import("../config/db.js");
  let server;
  try {
    await adminPool.query(`CREATE SCHEMA ${schema}`);
    const migrate = fileURLToPath(new URL("../migrate.js", import.meta.url));
    execFileSync(process.execPath, [migrate]);
    execFileSync(process.execPath, [migrate]);

    const { default: handler } = await import("../../api/index.js");
    server = handler.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}/api`;

    async function request(path, { method = "GET", body, cookie, expected = 200, headers } = {}) {
      const response = await fetch(base + path, {
        method, headers: { ...(body !== undefined && { "Content-Type": "application/json" }), ...(cookie && { Cookie: cookie }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = response.status === 204 ? null : await response.json();
      assert.equal(response.status, expected, `${method} ${path}: ${data?.message ?? response.status}`);
      return { data, cookie: response.headers.get("set-cookie")?.split(";")[0], headers: response.headers };
    }

    async function register(name) {
      const email = `${name}@example.test`;
      const { data: { user } } = await request("/auth/register", {
        method: "POST", body: { name, email, password }, expected: 201,
      });
      assert.equal(user.role, "customer");
      assert.equal(user.password, undefined);
      return user;
    }

    async function login(email) {
      const result = await request("/auth/login", { method: "POST", body: { email, password } });
      assert.match(result.headers.get("set-cookie"), /HttpOnly/);
      assert.match(result.headers.get("set-cookie"), /SameSite=Lax/);
      assert.equal(result.data.user.password, undefined);
      return result.cookie;
    }

    let users;
    let cookies;
    let category;
    let product;
    let accessory;
    let order;
    await t.test("readiness, registration, login, profile, revocable logout", async () => {
      assert.equal((await request("/health")).data.status, "ok");
      await request("/auth/me", { expected: 401 });
      assert.equal((await request("/auth/session")).data.user, null);
      await request("/auth/session", { headers: { Origin: "https://unrelated.example.test" }, expected: 403 });
      users = {};
      for (const name of ["buyer", "other", "seller", "vendor", "admin"]) users[name] = await register(name);
      const { rows: [account] } = await pool.query("SELECT password FROM users WHERE id = $1", [users.buyer.id]);
      assert.match(account.password, /^\$2[aby]\$/);
      await request("/auth/login", { method: "POST", body: { email: users.buyer.email, password: "wrong-password" }, expected: 401 });
      await pool.query("UPDATE users SET role = 'admin' WHERE id = $1", [users.admin.id]);
      const admin = await login(users.admin.email);
      for (const seller of ["seller", "vendor"]) {
        await request(`/users/${users[seller].id}`, { method: "PATCH", cookie: admin, body: { role: "seller", active: true } });
      }
      cookies = { admin };
      for (const name of ["buyer", "other", "seller", "vendor"]) cookies[name] = await login(users[name].email);
      const { data } = await request("/auth/me", { cookie: cookies.buyer });
      assert.equal(data.user.id, users.buyer.id);
      assert.equal((await request("/auth/session", { cookie: cookies.buyer })).data.user.id, users.buyer.id);
      await request("/auth/me", { method: "PATCH", cookie: cookies.buyer, body: { name: "Updated buyer" } });
      assert.equal((await request("/auth/me", { cookie: cookies.buyer })).data.user.name, "Updated buyer");
      await request("/auth/logout", { method: "POST", cookie: cookies.buyer, expected: 204 });
      await request("/auth/me", { cookie: cookies.buyer, expected: 401 });
      cookies.buyer = await login(users.buyer.email);
    });

    await t.test("seller catalog CRUD, stock controls, category administration, and wishlist", async () => {
      const created = await request("/categories", { method: "POST", cookie: cookies.admin, body: { name: "Test accessories" }, expected: 201 });
      category = created.data.category;
      await request(`/categories/${category.id}`, { method: "PUT", cookie: cookies.admin, body: { name: "Test equipment" } });
      const draft = { name: "Travel bag", brand: "Bazaar", price: "499.25", stock: 5, category_id: category.id };
      await request("/products", { method: "POST", body: draft, expected: 401 });
      await request("/products", { method: "POST", cookie: cookies.buyer, body: draft, expected: 403 });
      await request("/products", { method: "POST", cookie: cookies.seller, body: { ...draft, stock: -1 }, expected: 400 });
      const added = await request("/products", { method: "POST", cookie: cookies.seller, body: draft, expected: 201 });
      product = added.data.product;
      const update = { ...draft, name: "Weekend travel bag", version: product.version };
      product = (await request(`/products/${product.id}`, { method: "PUT", cookie: cookies.seller, body: update })).data.product;
      await request(`/products/${product.id}`, { method: "DELETE", cookie: cookies.vendor, expected: 404 });
      const search = await request(`/products?q=weekend&category=${category.id}&sort=price_asc`);
      assert.deepEqual(search.data.products.map(({ id }) => id), [product.id]);
      assert.equal((await request(`/products/${product.id}`)).data.product.price, "499.25");
      await request(`/wishlist/${product.id}`, { method: "PUT", cookie: cookies.buyer });
      assert.equal((await request("/wishlist", { cookie: cookies.buyer })).data.products[0].id, product.id);
      assert.equal((await request("/wishlist", { cookie: cookies.other })).data.products.length, 0);
      await request(`/wishlist/${product.id}`, { method: "DELETE", cookie: cookies.buyer, expected: 204 });
      assert.equal((await request("/wishlist", { cookie: cookies.buyer })).data.products.length, 0);

      accessory = (await request("/products", {
        method: "POST", cookie: cookies.vendor, body: { ...draft, name: "Luggage tag", stock: 1, price: "20.50" }, expected: 201,
      })).data.product;
      const scoped = await request("/products/manage", { cookie: cookies.seller });
      assert.deepEqual(scoped.data.products.map(({ id }) => id), [product.id]);
      await request(`/categories/${category.id}`, { method: "DELETE", cookie: cookies.admin, expected: 409 });
    });

    await t.test("cash-on-delivery checkout, authoritative total, idempotency, and order ownership", async () => {
      const items = [{ product_id: product.id, quantity: 2 }, { product_id: accessory.id, quantity: 1 }];
      const address = { name: "Test Buyer", email: users.buyer.email, phone: "9999999999", line: "1 Test Street", city: "Pune", postal_code: "411001" };
      const { data: quote } = await request("/orders/quote", { method: "POST", cookie: cookies.buyer, body: { items } });
      assert.equal(quote.total, "1019.00");
      const headers = { "Idempotency-Key": randomUUID() };
      const body = { items, address, expected_total: quote.total };
      await request("/orders", { method: "POST", cookie: cookies.buyer, headers, body: { ...body, expected_total: "1.00" }, expected: 409 });
      assert.equal((await request(`/products/${product.id}`)).data.product.stock, 5);
      const result = await request("/orders", { method: "POST", cookie: cookies.buyer, headers, body, expected: 201 });
      order = result.data.order;
      assert.equal(order.total, quote.total);
      assert.equal(order.payment_method, "cash_on_delivery");
      assert.equal(order.items.length, 2);
      assert.equal((await request("/orders", { method: "POST", cookie: cookies.buyer, headers, body })).data.order.id, order.id);
      assert.equal((await request(`/products/${product.id}`)).data.product.stock, 3);
      await request(`/products/${product.id}`, { method: "PUT", cookie: cookies.seller, body: product, expected: 409 });
      assert.equal((await request(`/products/${accessory.id}`)).data.product.stock, 0);
      await request("/orders", { method: "POST", cookie: cookies.other, headers: { "Idempotency-Key": randomUUID() }, body, expected: 409 });
      await request(`/orders/${order.id}`, { cookie: cookies.other, expected: 404 });
      assert.equal((await request("/orders", { cookie: cookies.other })).data.orders.length, 0);
      assert.equal((await request(`/orders/${order.id}`, { cookie: cookies.buyer })).data.order.id, order.id);
      assert.equal((await request("/orders", { cookie: cookies.buyer })).data.orders[0].id, order.id);
    });

    await t.test("concurrent buyers cannot oversell the final units", async () => {
      const items = [{ product_id: product.id, quantity: 3 }];
      const attempts = await Promise.all(["buyer", "other"].map(async (name) => {
        const address = { name, email: users[name].email, phone: "9999999999", line: "2 Test Street", city: "Pune", postal_code: "411001" };
        const response = await fetch(base + "/orders", {
          method: "POST",
          headers: { Cookie: cookies[name], "Content-Type": "application/json", "Idempotency-Key": randomUUID() },
          body: JSON.stringify({ items, address, expected_total: "1497.75" }),
        });
        return response.status;
      }));
      assert.deepEqual(attempts.sort(), [201, 409]);
      assert.equal((await request(`/products/${product.id}`)).data.product.stock, 0);
    });

    await t.test("multi-seller fulfillment, returns to stock, admin and catalog archive", async () => {
      const sellerOrders = (await request("/orders?scope=seller", { cookie: cookies.seller })).data.orders;
      const vendorOrders = (await request("/orders?scope=seller", { cookie: cookies.vendor })).data.orders;
      const sellerLine = sellerOrders.find(({ id }) => id === order.id).items[0];
      const vendorLine = vendorOrders.find(({ id }) => id === order.id).items[0];
      assert.equal(sellerLine.product_id, product.id);
      assert.equal(vendorLine.product_id, accessory.id);
      const sellerPath = `/orders/${order.id}/items/${sellerLine.id}`;
      const vendorPath = `/orders/${order.id}/items/${vendorLine.id}`;
      await request(vendorPath, { method: "PATCH", cookie: cookies.seller, body: { status: "shipped" }, expected: 404 });
      await request(sellerPath, { method: "PATCH", cookie: cookies.seller, body: { status: "shipped" } });
      await request(sellerPath, { method: "PATCH", cookie: cookies.seller, body: { status: "delivered" } });
      const adminOrders = (await request("/orders?scope=admin", { cookie: cookies.admin })).data.orders;
      assert.equal(adminOrders.find(({ id }) => id === order.id).items.length, 2);
      for (let retry = 0; retry < 2; retry += 1) {
        await request(vendorPath, { method: "PATCH", cookie: cookies.admin, body: { status: "cancelled" } });
      }
      assert.equal((await request(`/products/${accessory.id}`)).data.product.stock, 1);
      const { data: stats } = await request("/seller/stats", { cookie: cookies.seller });
      assert.equal(stats.delivered_value, "998.50");
      await request(`/products/${accessory.id}`, { method: "DELETE", cookie: cookies.vendor, expected: 204 });
      await request(`/products/${accessory.id}`, { expected: 404 });
      const completed = (await request(`/orders/${order.id}`, { cookie: cookies.buyer })).data.order;
      assert.equal(completed.items.length, 2);
      assert.equal(completed.total, "998.50");
      await request("/newsletter", { method: "POST", body: { email: "updates@example.test" }, expected: 204 });
      await request("/users", { cookie: cookies.buyer, expected: 403 });
      await request("/users", { cookie: cookies.admin });
    });
  } finally {
    if (server) await new Promise((resolve) => server.close(resolve));
    await pool.end();
    try {
      await adminPool.query(`DROP SCHEMA IF EXISTS ${schema} CASCADE`);
    } finally {
      await adminPool.end();
    }
  }
});
