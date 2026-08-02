# Requirements

> Part of the [FurniCraft documentation](README.md).

## 1. Functional Requirements

### Guest (not logged in)
- FR-1: Browse products with text search, category and price filtering, and sorting (newest/price/name/rating). — [`GET /products`](api-reference.md#get-products)
- FR-2: View product details by slug or id. — [`GET /products/:id`](api-reference.md#get-productsid)
- FR-3: View related products for a given product. — [`GET /products/:id/related`](api-reference.md#get-productsidrelated)
- FR-4: View store categories. — [`GET /products/categories`](api-reference.md#get-productscategories)
- FR-5: View a product's approved reviews (`isApproved: true`). — [`GET /products/:id/reviews`](api-reference.md#get-productsidreviews)
- FR-6: Create an account and log in. — [`POST /auth/register`](api-reference.md#post-authregister), [`POST /auth/login`](api-reference.md#post-authlogin)

### Logged-in customer (`customer`)
- FR-7: Manage a personal shopping cart (add/update quantity/remove item/clear). — [`cart`](../src/modules/cart) module
- FR-8: Manage a wishlist, with direct move-to-cart. — [`wishlist`](../src/modules/wishlist) module
- FR-9: Check out by converting the cart into an order, with a billing address and payment method. — [`POST /orders`](api-reference.md#post-orders)
- FR-10: View their own order history and a single order's details. — [`GET /orders`](api-reference.md#get-orders), [`GET /orders/:id`](api-reference.md#get-ordersid)
- FR-11: Write a review only for a product **they have actually purchased** (verified via `userHasPurchasedProduct`). — [`POST /products/:id/reviews`](api-reference.md#post-productsidreviews)
- FR-12: Prevent duplicate reviews from the same user on the same product (unique `productId+userId` index).

### Admin (`admin`)
- FR-13: Create and update products. — [`POST /admin/products`](api-reference.md#post-adminproducts), [`PATCH /admin/products/:id`](api-reference.md#patch-adminproductsid)
- FR-14: View all orders with status filtering. — [`GET /admin/orders`](api-reference.md#get-adminorders)
- FR-15: Change an order's status **only along allowed transitions** (e.g. it cannot jump directly from `pending` to `shipped`). — [`PATCH /admin/orders/:id/status`](api-reference.md#patch-adminordersidstatus), transition rules live in `ORDER_STATUS_TRANSITIONS` in [`constants.js`](../src/common/constants.js).

## 2. Non-Functional Requirements

| Requirement | How it's currently met |
| --- | --- |
| **Security** | JWT + bcrypt + helmet + restricted cors + rate limiting (general and auth-specific) + mongo-sanitize |
| **Data integrity under concurrency** | MongoDB transactions (`runInTransaction`) when creating an order, to prevent selling the same stock twice |
| **Consistency on retried requests** | Optional `Idempotency-Key` header — if sent and a prior order with the same key exists, that same order is returned instead of creating a duplicate |
| **Read scalability** | Uniform pagination (`getSkip`/`buildPaginationResult`) across all product/order listings |
| **Traceability** | `X-Request-Id` per request (auto-generated if not sent), included in error responses |
| **Testing** | Unit tests (`node --test`) for sensitive business logic (cart math, inventory, error shape) — see [`tests/`](../tests) |

## 3. Prerequisites

| Tool | Version | Why |
| --- | --- | --- |
| Node.js | 20+ (declared in [`package.json` → `engines`](../package.json)) — required for the global `crypto`/Web Crypto API the `mongodb` driver depends on; also polyfilled defensively in [`db/mongo.js`](../src/db/mongo.js) in case a host ignores `engines` | Server runtime |
| MongoDB | Any recent version compatible with the driver in use | Primary database |
| npm | Ships with Node | Installing dependencies |

> To get real transaction behavior instead of always falling back to the non-transactional path, MongoDB should ideally run as a replica set (even a single-node one via `rs.initiate()`) rather than standalone. See the "Transactions" section in [architecture.md](architecture.md).

## 4. Environment variables (`.env`)

Reference: [`.env.example`](../.env.example):

| Variable | Required? | Description |
| --- | --- | --- |
| `PORT` | No (defaults to `5000`) | Server port |
| `NODE_ENV` | No (defaults to `development`) | `development` or `production` |
| `MONGO_URI` | **Yes** | MongoDB connection string — the server refuses to boot without it ([`validateConfig`](../src/config/env.js)) |
| `JWT_SECRET` | **Yes in production** | JWT signing secret; in development it falls back to an insecure default (`dev-secret`), but the server refuses to boot with that value in `production` |
| `JWT_EXPIRES_IN` | No (defaults to `12h`) | Token lifetime |
| `CLIENT_ORIGIN` | No (defaults to `http://localhost:3000`) | The single allowed CORS origin (see `corsOptions` in [`app.js`](../src/app.js)) — only one value at a time, so a deployed frontend and a local dev frontend can't both reach the API simultaneously without changing this |

## 5. Roles matrix

| Operation | Guest | customer | admin |
| --- | :---: | :---: | :---: |
| Browse products/categories/reviews | ✅ | ✅ | ✅ |
| Register / log in | ✅ | — | — |
| Cart and wishlist | ❌ | ✅ | ✅ |
| Create an order | ❌ | ✅ | ✅ |
| Review a purchased product | ❌ | ✅ | ✅ |
| Manage products (`/admin/products`) | ❌ | ❌ | ✅ |
| Manage order status (`/admin/orders`) | ❌ | ❌ | ✅ |

Actually enforced via [`authRequired`](../src/common/middleware/auth.js) and [`requireRole`](../src/common/middleware/requireRole.js), applied at the router level per module (e.g. [`admin.routes.js`](../src/modules/admin/admin.routes.js) applies `router.use(authRequired, requireRole("admin"))` before all of its routes).
