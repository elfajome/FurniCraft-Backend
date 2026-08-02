<div align="center">

# 🪑 FurniCraft API

**A production-minded REST API for a furniture e-commerce platform.**
Built on Node.js and MongoDB, with the same attention to joinery and finish that goes into the furniture it sells.

![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=flat-square&logo=node.js&logoColor=white)
![Express](https://img.shields.io/badge/Express-5-000000?style=flat-square&logo=express&logoColor=white)
![MongoDB](https://img.shields.io/badge/MongoDB-Mongoose-47A248?style=flat-square&logo=mongodb&logoColor=white)
![Zod](https://img.shields.io/badge/Validation-Zod-3E67B1?style=flat-square)
![JWT](https://img.shields.io/badge/Auth-JWT-000000?style=flat-square&logo=jsonwebtokens&logoColor=white)
![Tests](https://img.shields.io/badge/tests-node%3A--test-25c2a0?style=flat-square)

[Documentation](docs/README.md) · [API Reference](docs/api-reference.md) · [Architecture](docs/architecture.md) · [Quick Start](#-quick-start)

</div>

---

## What is this?

FurniCraft is the backend for a furniture store — the part nobody sees but everybody depends on. It's not a toy CRUD demo: checkout runs inside a real MongoDB transaction, prices are snapshotted so a mid-cart price change can't silently overcharge a customer, retried checkouts are idempotent, and every order status change is validated against an explicit state machine instead of "just trust the client."

There is no frontend here on purpose — this is a clean API surface meant to be consumed by whatever client you build next (web, mobile, or both).

## ✨ Features

**Commerce core**
- 🛍️ Product catalog with search, category/price filtering, sorting, and variants (size/color) with per-variant stock and pricing
- 🛒 Cart with server-side price snapshots and automatic total recalculation
- ❤️ Wishlist with one-call move-to-cart
- 📦 Checkout that turns a cart into an order atomically
- ⭐ Verified-purchase-only product reviews, with auto-updated rating aggregates
- 🛠️ Admin surface for catalog and order-status management, gated by role

**Built to not fall over**
- 🔒 Transactional checkout — stock decrement, order creation, and cart clearing succeed or fail together, with a graceful fallback on non-replica-set MongoDB
- 🔁 Idempotency-key support so a retried checkout request can't create a duplicate order
- 💰 Price-drift protection — checkout rejects if a product's price moved more than 1% since it was added to the cart
- 🚦 An explicit order-status state machine (`pending → confirmed → paid → shipped → delivered`, or `cancelled`) — illegal transitions are rejected, not silently accepted

**Security & hygiene**
- 🔐 JWT auth with role-based access control (`customer` / `admin`)
- 🧱 helmet, scoped CORS, and MongoDB operator-injection sanitization on every request
- 🐢 Tiered rate limiting — a general API limit, plus a tighter one on `/auth/login` and `/auth/register` to blunt credential-stuffing
- ✅ Zod-validated input at every boundary (body, query, params)

## 🛠️ Tech Stack

| Layer | Choice |
| --- | --- |
| Runtime | Node.js 18+, ES Modules |
| Framework | Express 5 |
| Database | MongoDB via Mongoose |
| Validation | Zod |
| Auth | JSON Web Tokens (`jsonwebtoken`, `bcryptjs`) |
| Security middleware | helmet, cors, express-rate-limit, express-mongo-sanitize |
| Testing | Node's built-in test runner (`node --test`) |

Full architecture rationale — including request lifecycle, error handling, and the transaction wrapper — lives in [`docs/architecture.md`](docs/architecture.md).

## 🚀 Quick Start

```bash
# 1. Clone and install
git clone <your-repo-url>
cd FurniCraft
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

## 📡 API at a glance

Every route is prefixed with `/api/v1` and returns a consistent envelope (`{ success, data }` or `{ success: false, error }`).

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

Unit tests cover the business-logic edges that matter most — cart math, stock/variant resolution, pagination, and the shared error shape — using Node's built-in test runner, no extra dependencies required.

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

- [ ] Refresh tokens / session revocation
- [ ] Payment gateway integration (currently manual admin-confirmed payment status)
- [ ] Redis caching for hot product listings
- [ ] CI pipeline (lint + test on push)

## 🤝 Contributing

Issues and pull requests are welcome. If you're proposing a non-trivial change, open an issue first so we can talk through the approach — especially anything touching checkout or order-status transitions, where correctness matters more than speed.

---

<div align="center">

Built with care — because good furniture deserves a solid backend.

</div>
