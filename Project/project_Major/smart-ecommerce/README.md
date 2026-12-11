# Bazaar · Smart E-Commerce Marketplace

Bazaar is a multi-vendor marketplace built with React, Vite, Tailwind CSS, Redux Toolkit, Express, and PostgreSQL.

- Customers can register, browse and filter the catalog, save products, edit their profile name, check out, and review order history and details.
- Sellers manage their own products, prices, inventory, and order-item fulfillment.
- Administrators manage account access, products, categories, and fulfillment across the marketplace.
- The cart stays in the current browser. Wishlists, inventory, and orders live in PostgreSQL.
- Checkout uses cash on delivery. Shipping is ₹99 and is free on subtotals over ₹1,000. Newsletter signups are stored in PostgreSQL for export to a mailing service.

## Live site

[Bazaar Marketplace](https://bazaar-smart-ecommerce.vercel.app)

## Local setup

Use Node.js 24, npm, and PostgreSQL. Run the commands from the `smart-ecommerce` directory.

```sh
npm ci
npm ci --prefix backend
```

Create an empty PostgreSQL database. Copy `backend/.env.example` to `backend/.env` and set its connection string and JWT secret. Generate a secret with:

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Then migrate and start the backend:

```sh
npm run migrate
npm start
```

In another terminal, run `npm run dev`. Use the URL printed by Vite. Vite proxies requests under `/api` to the local Express server. The backend readiness endpoint is `GET /api/health`.

The migration initializes the marketplace schema and starter categories. Register the first administrator through the normal registration form, then promote that exact email using a trusted PostgreSQL console:

```sql
UPDATE users SET role = 'admin' WHERE email = 'your-admin@example.com' AND active;
```

Log in as this administrator and use **Admin → Users** to grant seller access. Add products through the seller dashboard. For a database created manually under the old version, take a backup and migrate a fresh database first. Import legacy records only after mapping seller ownership, categories, and order line items. The old project did not ship a schema or enough historical order data to infer those mappings.

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Backend and Vercel | PostgreSQL connection URI. Use a direct connection for migrations and a TLS-enabled pooled URI at runtime on Vercel. |
| `JWT_SECRET` | Backend and Vercel | At least 32 UTF-8 bytes. Use a randomly generated value. Rotation invalidates existing sessions. |
| `PORT` | Standalone backend | Optional. Defaults to `5000`. |
| `HOST` | Standalone backend | Optional. Defaults to `127.0.0.1`. Set `0.0.0.0` behind a production reverse proxy. |
| `CORS_ORIGINS` | Backend and Vercel | Comma-separated exact HTTPS origins for custom domains or a same-site split setup. No trailing slashes. Vercel system deployment hosts are allowed automatically when available. |
| `VITE_API_BASE_URL` | Frontend build | Defaults to `/api`. Keep the relative URL for same-origin API routing. A direct separate API origin must be HTTPS and same-site with the frontend for the session cookie. |
| `API_PROXY_TARGET` | Vite dev and preview | Defaults to `http://127.0.0.1:5000`. Override when Express listens elsewhere. |
| `TEST_DATABASE_URL` | Integration tests only | Direct connection to a disposable test database. The suite creates and drops a uniquely named schema. |

Keep credentials in ignored local environment files or the hosting provider’s environment settings. The old `backend/.env` was tracked. Rotate any values from it that were ever used on a reachable service.

## Build and test

```sh
npm run lint
npm run build
npm run preview
npm test
```

`npm run build` generates `dist/`. The preview server expects a running API. Export `TEST_DATABASE_URL` before running `npm test` to execute the PostgreSQL-backed API suite. The suite reports a skip without that variable.

## Deploy on Vercel

The separate [Bazaar Vercel project](https://vercel.com/adityatiwari-devv/bazaar-smart-ecommerce) is connected to [Coding-Block-Internship](https://github.com/AdityaaaTiwari/Coding-Block-Internship).

| Setting | Value |
| --- | --- |
| Vercel project | `bazaar-smart-ecommerce` |
| Production branch | `main` |
| Root directory | `Project/project_Major/smart-ecommerce` |
| Framework and runtime | Vite on Node.js 24 |

### Automatic production deployment

1. In Vercel, connect the GitHub repository to the separate Bazaar project. Set the root directory and runtime shown above. Under **Settings → Environments → Production**, set **Branch Tracking** to `main`.
2. Provision PostgreSQL with [Neon](https://neon.com/docs/connect/connect-from-any-app) or a compatible provider. Apply `npm run migrate` with the direct TLS connection. Set `DATABASE_URL` to the pooled TLS connection and `JWT_SECRET` to a generated secret in Vercel’s Production environment. Use a separate database or branch for previews that need database access.
3. Open a pull request into `main` and wait for the GitHub checks. A merge or push to `main` triggers a production deployment automatically. Vercel builds the Bazaar subdirectory using its checked-in `vercel.json`.
4. In Vercel, confirm the production deployment is **Ready** and lists the expected GitHub commit. Then open the [live storefront](https://bazaar-smart-ecommerce.vercel.app) and check the [API readiness endpoint](https://bazaar-smart-ecommerce.vercel.app/api/health). For a checkout smoke test, use a test account and product.

Leave `VITE_API_BASE_URL` unset for same-origin API routing. For a custom frontend domain, add its exact HTTPS origin to `CORS_ORIGINS`.

Vercel serves the Vite build and routes `/api` to the Express export in `api/index.js`. The standalone Node listener is used locally or on a persistent backend host. For a separate backend, run `npm start` with `NODE_ENV=production` behind HTTPS, and configure your frontend host to send `/api/*` to Express on the same public origin before applying its SPA fallback.

For maintenance, periodically delete expired rows from `sessions` and `auth_attempts` using `expires_at <= now()`. The rows are checked for expiry at request time.

- [GitHub deployments and production branches](https://vercel.com/docs/git)
- [Vite and SPA routing on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
- [PostgreSQL connection pooling on Vercel](https://vercel.com/kb/guide/connection-pooling-with-functions)
