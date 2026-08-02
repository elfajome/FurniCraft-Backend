<div align="center">

# 🪑 FurniCraft API

**The backend for a furniture store that behaves like a real store — not a CRUD demo wearing a trench coat.**

Transactional checkout. Price-drift protection. Idempotent retries. An order lifecycle that can't be talked into an illegal state. Built on Node.js and MongoDB, with the same attention to joinery and finish that goes into the furniture it sells.

![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Zod](https://img.shields.io/badge/Validation-Zod-3E67B1?style=flat-square)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Tests](https://img.shields.io/badge/tests-23%20passing-25c2a0?style=flat-square)
![Deploy](https://img.shields.io/badge/deployed-Railway-0B0D0E?style=flat-square&logo=railway&logoColor=white)

**[🌐 Live API](https://furnicraft-backend-production.up.railway.app/health)** · [Documentation](docs/README.md) · [API Reference](docs/api-reference.md) · [Quick Start](#-quick-start)

</div>

---

## Why this exists

Most portfolio backends are a `Product.find()` wrapped in Express and called an API. This one is built around the three failure modes that actually break e-commerce systems once real users show up:

- **A customer double-clicks "Place Order"** on a flaky connection. Most APIs create two orders and charge twice. This one doesn't — an `Idempotency-Key` makes the retry return the *original* order instead of a duplicate.
- **A product's price changes while it's sitting in someone's cart.** Most APIs just charge whatever the cart snapshot says. This one compares that snapshot against the live price at checkout and rejects the order if it drifted more than 1%, before either side gets shortchanged.
- **Two customers race for the last unit of something.** Most APIs let both requests succeed and oversell it. This one decrements stock and creates the order inside a single MongoDB transaction — it's all-or-nothing, not "probably fine."

None of that is decorative — see [Engineering Highlights](#-engineering-highlights) below for exactly how, and [`docs/architecture.md`](docs/architecture.md) for the full rationale.

There is no frontend here on purpose — this is a clean API surface meant to be consumed by whatever client you build next (web, mobile, or both). The [FurniCraft frontend](https://github.com/elfajome/FurniCraft) is one such client, live at [furni-craft-front-end.vercel.app](https://furni-craft-front-end.vercel.app).

## 🌐 Live API

Deployed on Railway: **[furnicraft-backend-production.up.railway.app](https://furnicraft-backend-production.up.railway.app)**

```bash
curl https://furnicraft-backend-production.up.railway.app/health
```

`CLIENT_ORIGIN` is currently locked to the live frontend's origin above — a request from anywhere else (including a local `npm run dev` frontend) will be rejected by CORS. To hit this API from your own frontend, either run the backend locally instead (see [Quick Start](#-quick-start)) or update `CLIENT_ORIGIN` in Railway's environment variables.

## 🔧 Engineering Highlights

A closer look at the parts of this codebase that aren't just "another endpoint":

<table>
<tr><td width="30%"><strong>Transactional checkout</strong></td>
<td>

Stock decrement, order creation, and cart clearing happen inside one `runInTransaction` block ([`db/transaction.js`](src/db/transaction.js)) — they succeed or roll back together. On a non-replica-set MongoDB (most local setups), it detects that and gracefully retries without a transaction instead of crashing, so it still works in development.

</td></tr>
<tr><td><strong>Idempotent checkout retries</strong></td>
<td>

`POST /orders` accepts an `Idempotency-Key` header. A retried request with the same key returns the order that already exists instead of creating a second one — the safety net for double-clicks and network retries.

</td></tr>
<tr><td><strong>Price-drift protection</strong></td>
<td>

Every cart line stores a `unitPriceSnapshot` at add-time. At checkout, that snapshot is compared against the product's live price ([`orders.service.js`](src/modules/orders/orders.service.js) → `priceChanged()`); a drift past a 1% tolerance rejects the order rather than silently honoring a stale price.

</td></tr>
<tr><td><strong>Order state machine</strong></td>
<td>

Status transitions (`pending → confirmed → paid → shipped → delivered`, or `cancelled`) are validated against an explicit allow-list (`ORDER_STATUS_TRANSITIONS`) — jumping straight from `pending` to `shipped` is rejected with a `400`, not silently accepted.

</td></tr>
<tr><td><strong>Layered, not spaghetti</strong></td>
<td>

Every module follows the same `routes → validator → controller → service → repository` shape, with each layer explicitly forbidden from doing the next layer's job (see the table in [`docs/architecture.md`](docs/architecture.md#layered--modular-architecture)). Business rules live in one place, not scattered across controllers.

</td></tr>
</table>

## 🧭 Request Lifecycle

```mermaid
flowchart LR
    A[Client] --> B["helmet · cors · rate-limit"]
    B --> C["validate(schema)"]
    C --> D{Auth required?}
    D -- yes --> E[authRequired + role check]
    D -- no --> F[controller]
    E --> F
    F --> G[service — business rules]
    G --> H[repository — Mongoose]
    H --> I[(MongoDB)]
    G -. AppError .-> J[errorHandler]
    F --> K[Uniform JSON response]
```

The full diagram, plus every middleware and error path, is in [`docs/architecture.md`](docs/architecture.md#request-lifecycle).

## ✨ Features

**Commerce core**
- 🛍️ Product catalog with search, category/price filtering, sorting, and variants (size/color) with per-variant stock and pricing
- 🛒 Cart with server-side price snapshots and automatic total recalculation
- ❤️ Wishlist with one-call move-to-cart
- 📦 Checkout that turns a cart into an order atomically
- ⭐ Verified-purchase-only product reviews, with auto-updated rating aggregates
- 🛠️ Admin surface for catalog and order-status management, gated by role

**Security & hygiene**
- 🔐 JWT auth with role-based access control (`customer` / `admin`)
- 🧱 helmet, scoped CORS, and MongoDB operator-injection sanitization on every request
- 🐢 Tiered rate limiting — a general API limit, plus a tighter one on `/auth/login` and `/auth/register` to blunt credential-stuffing
- ✅ Zod-validated input at every boundary (body, query, params)

## 🛠️ Tech Stack

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 20+, ES Modules |
| Framework | Express 5 |
| Database | MongoDB via Mongoose |
| Validation | Zod |
| Auth | JSON Web Tokens (`jsonwebtoken`, `bcryptjs`) |
| Security middleware | helmet, cors, express-rate-limit, express-mongo-sanitize |
| Testing | Node's built-in test runner (`node --test`) |
| Hosting | Railway |

Full architecture rationale — including request lifecycle, error handling, and the transaction wrapper — lives in [`docs/architecture.md`](docs/architecture.md).

## 🚀 Quick Start

```bash
# 1. Clone and install
git clone https://github.com/elfajome/FurniCraft-Backend.git
cd FurniCraft-Backend
npm install

# 2. Configure environment
cp .env.example .env
# then edit .env — at minimum, point MONGO_URI at a running MongoDB instance

# 3. (Optional) seed sample categories, products, and demo accounts
npm run seed

# 4. Run it
npm run dev
```

The API comes up at `http://localhost:5000/api/v1`, with a health check at `http://localhost:5000/health`.

Seeded demo accounts (after `npm run seed`):

| Role | Email | Password |
| --- | --- | --- |
| Customer | `demo@furnicraft.com` | `Password123` |
| Admin | `admin@furnicraft.com` | `Admin12345` |

## 📡 API at a Glance

27 endpoints across 6 modules, every route prefixed with `/api/v1` and returning a consistent envelope (`{ success, data }` or `{ success: false, error }`).

| Method | Endpoint | Auth | Purpose |
| --- | --- | :---: | --- |
| `POST` | `/auth/register` | — | Create an account |
| `POST` | `/auth/login` | — | Sign in |
| `GET` | `/products` | — | Browse, search, filter, sort |
| `POST` | `/cart/items` | 🔒 | Add an item to the cart |
| `POST` | `/wishlist/items/:productId/move-to-cart` | 🔒 | Wishlist → cart, one call |
| `POST` | `/orders` | 🔒 | Checkout (transactional, idempotent) |
| `GET` | `/orders/:id` | 🔒 | Track an order |
| `PATCH` | `/admin/orders/:id/status` | 🔒👑 | Advance an order through its lifecycle |

This is a taste, not the whole menu — every endpoint, request/response shape, and error code is documented in **[`docs/api-reference.md`](docs/api-reference.md)**.

## 🗂️ Project Structure

```
src/
├── app.js              # Express app: middleware + route mounting
├── server.js            # Entry point: DB connection → HTTP server
├── config/               # Environment loading & validation
├── db/                    # MongoDB connection + transaction wrapper
├── models/                 # Mongoose schemas
├── common/                  # Errors, middleware, utils, constants
└── modules/
    ├── auth/                 # Register, login, current user
    ├── products/              # Catalog, categories, reviews
    ├── cart/                   # Shopping cart
    ├── wishlist/                # Wishlist + move-to-cart
    ├── orders/                   # Checkout, order history
    ├── admin/                     # Product & order management
    └── shared/                     # Cross-module logic (pricing, stock, pagination)
tests/                          # Unit tests (node --test)
docs/                            # Full documentation set
```

Each module follows the same shape: `routes → validator → controller → service → repository`. Details in [`docs/architecture.md`](docs/architecture.md#layered--modular-architecture).

## 🧪 Testing

```bash
npm test
```

23 unit tests covering the business-logic edges that matter most — cart math, stock/variant resolution, pagination, and the shared error shape — using Node's built-in test runner, no extra dependencies required.

## 📖 Documentation

This README is the front door. For everything else:

| | |
| --- | --- |
| 🧭 [`docs/README.md`](docs/README.md) | Documentation index & navigation map |
| 🗺️ [`docs/overview.md`](docs/overview.md) | Domain, user journeys, project map |
| ✅ [`docs/requirements.md`](docs/requirements.md) | Functional/non-functional requirements, env vars, roles |
| 🏗️ [`docs/architecture.md`](docs/architecture.md) | Request lifecycle, middleware, transactions, security |
| 🧬 [`docs/data-model.md`](docs/data-model.md) | Schemas, ER diagram, order-status state machine |
| 📡 [`docs/api-reference.md`](docs/api-reference.md) | Every endpoint, in detail |

## 🗺️ Roadmap

- [x] Deploy to a live environment (Railway)
- [ ] Support multiple allowed CORS origins (`CLIENT_ORIGIN` is currently a single value, so a deployed frontend and local dev can't both reach the API at once)
- [ ] Refresh tokens / session revocation
- [ ] Payment gateway integration (currently manual admin-confirmed payment status)
- [ ] Redis caching for hot product listings
- [ ] CI pipeline (lint + test on push)
- [ ] Object storage (S3/Cloudinary) for product images instead of local disk

## 🤝 Contributing

Issues and pull requests are welcome. If you're proposing a non-trivial change, open an issue first so we can talk through the approach — especially anything touching checkout or order-status transitions, where correctness matters more than speed.

---

<div align="center">

Built with care — because good furniture deserves a solid backend.

</div>
