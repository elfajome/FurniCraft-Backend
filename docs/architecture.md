# Architecture

> Part of the [FurniCraft documentation](README.md). See also [overview.md](overview.md) for general context.

## Layered / Modular Architecture

Every module under [`src/modules/`](../src/modules) follows the same five-layer pattern:

```
routes.js  →  validator.js  →  controller.js  →  service.js  →  repository.js
 (Express)     (Zod schema)     (HTTP I/O)       (business logic)   (DB queries)
```

| Layer | Responsibility | Must not do |
| --- | --- | --- |
| **routes** | Define the route + wire middleware (auth, validate) in the correct order | Business logic |
| **validator** | Define Zod schemas for body/query/params | Touch the database |
| **controller** | Extract data from `req`, call the service, return a uniform response via [`api.js`](../src/common/utils/api.js) | Business logic or direct queries |
| **service** | All business logic: domain rule checks, price computation, throwing `AppError` | Build an HTTP response directly |
| **repository** | Mongoose queries only (`find`, `create`, `updateOne`...) | Throw domain errors (only returns data/null) |

Modules: [`auth`](../src/modules/auth), [`products`](../src/modules/products), [`cart`](../src/modules/cart), [`wishlist`](../src/modules/wishlist), [`orders`](../src/modules/orders), [`admin`](../src/modules/admin).

Plus the [`shared`](../src/modules/shared) module, which has no routes/controller of its own — just shared logic called from the other modules:

- [`helpers.js`](../src/modules/shared/helpers.js) — cart total recalculation (`recalcCart`), order number generation, pagination.
- [`inventory.service.js`](../src/modules/shared/inventory.service.js) — resolving the correct variant, computing effective price, checking/decrementing stock.
- [`cart-line.service.js`](../src/modules/shared/cart-line.service.js) — adding/merging a cart line.
- [`seed.js`](../src/modules/shared/seed.js) — sample data for development (`npm run seed`).

## Request Lifecycle

```mermaid
flowchart LR
    A[Client] --> B["helmet / cors / rate-limit"]
    B --> C["express.json + cookie-parser"]
    C --> D["mongo-sanitize"]
    D --> E["morgan logging"]
    E --> F["/api/v1 router"]
    F --> G["module router"]
    G --> H["validate(schema) middleware"]
    H --> I{"Requires login?"}
    I -- yes --> J["authRequired"]
    J --> K{"Requires a specific role?"}
    I -- no --> L[controller]
    K -- yes --> M["requireRole('admin')"]
    K -- no --> L
    M --> L
    L --> N[service]
    N --> O[repository]
    O --> P[(MongoDB)]
    N -->|"AppError?"| Q[errorHandler]
    L --> R["Uniform JSON response"]
```

Fully defined in [`app.js`](../src/app.js) and [`routes/index.js`](../src/routes/index.js).

### Shared middleware (`src/common/middleware`)

| File | Purpose |
| --- | --- |
| [`auth.js`](../src/common/middleware/auth.js) | `authRequired` — reads `Authorization: Bearer <token>`, verifies the JWT, and injects `req.user` (`{ sub, email, roles }`) |
| [`requireRole.js`](../src/common/middleware/requireRole.js) | Checks that `req.user.roles` contains one of the required roles, otherwise `403` |
| [`validate.js`](../src/common/middleware/validate.js) | Runs Zod schemas against `query`/`params`/`body`, and safely replaces the values with the validated version (without reassigning `req.query` directly, since it's read-only in Express 5) |
| [`errorHandler.js`](../src/common/middleware/errorHandler.js) | `notFound` (generic 404) and `errorHandler` (converts any error — `AppError`, Mongoose validation error, JWT error, duplicate key `11000` — into a uniform JSON response) |

## Error Handling

Every expected business-logic error is thrown as an [`AppError`](../src/common/errors/AppError.js):

```js
throw new AppError(statusCode, code, message, details?, requestId?);
```

It automatically flows through `asyncHandler` (from [`api.js`](../src/common/utils/api.js)), which wraps every controller with `Promise.resolve(fn(...)).catch(next)`, so no manual `try/catch` is needed in controllers.

Uniform error response:
```json
{
  "success": false,
  "error": {
    "code": "PRODUCT_UNAVAILABLE",
    "message": "...",
    "details": [],
    "requestId": "...",
    "timestamp": "..."
  }
}
```

The full list of codes lives in [`ERROR_CODES`](../src/common/constants.js).

## Transactions

[`db/transaction.js`](../src/db/transaction.js) exposes `runInTransaction(callback)`:

- Starts a Mongo session and runs `callback(session)` inside `session.withTransaction(...)`.
- If the transaction fails because the connection is standalone (not a replica set — the case for most local development environments), the error message is caught and the operation is retried without a transaction (`callback(null)`).
- Used in the two flows most sensitive to race conditions: [`orders.service.createOrder`](../src/modules/orders/orders.service.js) (decrementing stock + creating the order + clearing the cart as one unit) and [`wishlist.service.moveToCart`](../src/modules/wishlist/wishlist.service.js).

> **Operational note**: in a real production environment, MongoDB should be configured as a replica set (even a single-node one) for transactions to actually run instead of always falling back to the non-transactional path. See [requirements.md](requirements.md).

## Cart totals and the checkout price-drift check

- When an item is added to the cart, `unitPriceSnapshot` (a price snapshot at that moment) is stored.
- [`recalcCart`](../src/modules/shared/helpers.js) recomputes `subTotal`/`shippingTotal`/`grandTotal` after any cart mutation, based on [`CART.DEFAULT_SHIPPING_FEE`](../src/common/constants.js) and `CART.FREE_SHIPPING_THRESHOLD`.
- When an order is actually created, `unitPriceSnapshot` is compared against the product's current real price; if the difference exceeds `PRICE_CHANGE_TOLERANCE` (1%), the order is rejected with a `PRICE_CHANGED` error instead of completing a purchase at a stale price that would be unfair to either party. See `priceChanged()` in [`orders.service.js`](../src/modules/orders/orders.service.js).

## Security

Applied in [`app.js`](../src/app.js):

- `helmet()` — default security HTTP headers.
- `cors()` restricted to `CLIENT_ORIGIN` from [`env.js`](../src/config/env.js) (not open to everyone by default).
- `express-rate-limit` — a general limit for the whole API (`RATE_LIMIT` in [`constants.js`](../src/common/constants.js)), and a tighter limit specific to `/auth/register` and `/auth/login` (`AUTH_RATE_LIMIT`) defined in [`auth/router.js`](../src/modules/auth/router.js) to slow down password-guessing attacks.
- `express-mongo-sanitize` — strips Mongo operator injection (`$where`, `$gt`, ...) from `req.body`/`req.params`/`req.query` before any query touches them.
- Passwords are hashed with `bcryptjs` (never stored in plaintext).
- JWTs are stateless — there is currently no actual revocation or refresh-token mechanism; `logout` is a no-op on the server side (the client is expected to discard the token locally).
- Uploaded product images ([`common/middleware/upload.js`](../src/common/middleware/upload.js)) go through `multer` with a mimetype allowlist (JPEG/PNG/WEBP/GIF), a 5MB size limit, and a generated filename (the original filename is never trusted or used on disk). The `/uploads` static route is exempted from helmet's default `Cross-Origin-Resource-Policy: same-origin` (set to `cross-origin` instead) since these are public images meant to be `<img>`-loaded from the frontend's own origin.

## Known limitations

These aren't bugs, but simple design decisions worth revisiting as the project grows:

1. **No true server-side session revocation** — a JWT stays cryptographically valid until it expires; the server itself never invalidates one early. The frontend covers the practical cases this creates (see `docs/BACKEND-INTEGRATION.md` in the frontend repo): it calls `GET /auth/me` on load, which *does* hit the database and returns `404` for a deleted account, and treats any `401` from any endpoint as "log out now" — but a disabled/deleted account's token is only actually rejected the next time a client checks, not the instant an admin acts. A real fix (short-lived access tokens + a revocable refresh token, or a server-side denylist) is still open.
2. **`sanitizeText`** ([`sanitize.js`](../src/common/utils/sanitize.js)) strips HTML tags only and keeps the inner content — fine for basic formatting cleanup, but **not a substitute** for proper output escaping in any frontend that renders this data.
3. **No application-level caching** (e.g. Redis) for hot product listings — every request goes straight to MongoDB.
4. **Order status and payment status are separate** (`status` and `paymentStatus`) with no automatic linkage between them (e.g. payment confirmation is a manual admin action rather than coming from a real payment gateway) — expected for an MVP without a real payment gateway integration.
5. **Uploaded product images don't survive a redeploy** — `POST /admin/products/upload-image` ([`upload.js`](../src/common/middleware/upload.js)) writes to local disk (`uploads/products/`), which is ephemeral on Railway (and most PaaS hosts): every redeploy starts from a fresh container, so any previously uploaded image is gone and its URL 404s. Fine for the seeded Unsplash-hosted images, but a real fix means switching to object storage (S3, Cloudinary, etc.) before uploads are used for anything that needs to persist.
