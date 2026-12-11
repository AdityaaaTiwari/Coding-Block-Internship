# Bazaar · Smart E-Commerce Marketplace

Bazaar is a multi-vendor marketplace built with React, Vite, Tailwind CSS, Redux Toolkit, Express, and PostgreSQL.

- Customers can register, browse and filter the catalog, save products, edit their profile name, check out, and review order history and details.
- Sellers manage their own products, prices, inventory, and order-item fulfillment.
- Administrators manage account access, products, categories, and fulfillment across the marketplace.
- The cart stays in the current browser. Wishlists, inventory, and orders live in PostgreSQL.
- Checkout uses cash on delivery. Shipping is ₹99 and is free on subtotals over ₹1,000. Newsletter signups are stored in PostgreSQL for export to a mailing service.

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

1. Provision PostgreSQL with [Neon](https://neon.com/docs/connect/connect-from-any-app) or a compatible provider. Apply `npm run migrate` using the direct TLS connection URI. Use a separate database or branch for preview environments.
2. Set the Vercel project’s Root Directory to `Project/project_Major/smart-ecommerce` if importing the current enclosing monorepo. Use `smart-ecommerce` or the repository root when importing a narrower repository. Select the Vite preset and Node.js 24. The checked-in Vercel config installs both packages and supplies the SPA and API rewrites.
3. Set `DATABASE_URL` to the provider’s pooled TLS URI and `JWT_SECRET` to a generated secret. Add the exact HTTPS frontend origin to `CORS_ORIGINS` for a custom domain. Leave `VITE_API_BASE_URL` unset for the combined deployment.
4. Deploy through Vercel when authorized. Check `/api/health`, directly open a route such as `/products`, then test login and a cash-on-delivery checkout with a test account and product.

Vercel serves the Vite build and routes `/api` to the Express export in `api/index.js`. The standalone Node listener is used locally or on a persistent backend host. For a separate backend, run `npm start` with `NODE_ENV=production` behind HTTPS, and configure your frontend host to send `/api/*` to Express on the same public origin before applying its SPA fallback.

For maintenance, periodically delete expired rows from `sessions` and `auth_attempts` using `expires_at <= now()`. The rows are checked for expiry at request time.

- [Vite and SPA routing on Vercel](https://vercel.com/docs/frameworks/frontend/vite)
- [Vercel rewrites](https://vercel.com/docs/routing/rewrites)
- [PostgreSQL connection pooling on Vercel](https://vercel.com/kb/guide/connection-pooling-with-functions)
