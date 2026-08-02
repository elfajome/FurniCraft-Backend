# Project Overview

> Part of the [FurniCraft documentation](README.md).

## What is FurniCraft?

**FurniCraft** is the backend (REST API) for a furniture e-commerce store. The project has no frontend — it is only the API that a separate web/mobile client is expected to consume. Built with:

- **Node.js + Express 5** — the core server framework.
- **MongoDB + Mongoose** — database and ODM layer.
- **Zod** — request validation.
- **JWT** — stateless authentication.

See [`../package.json`](../package.json) for the full dependency list, and [requirements.md](requirements.md) for runtime prerequisites.

## Domain

The project covers a full furniture e-commerce shopping lifecycle:

1. **Product browsing** — categories, search, price filtering, sorting, related products, reviews.
2. **Shopping cart** — add/update/remove items, with a price snapshot captured at add time.
3. **Wishlist** — save products for later, and move them directly into the cart.
4. **Orders (checkout)** — convert a cart into an actual order, decrementing stock, computing shipping, and verifying the price hasn't drifted significantly since it was added to the cart.
5. **Admin dashboard** — manage products (create/update), and manage order status (confirmed → paid → shipped → delivered, or cancelled).

## Users and roles

There are only two roles, stored in the `roles` array field on the [`User`](../src/models/userSchema.js) model:

| Role | Can do |
| --- | --- |
| `customer` | Browse, cart, wishlist, orders, reviews (only for products actually purchased) |
| `admin` | Everything above + manage products and order statuses via `/admin/*` |

There is no public self-registration as an admin — the role is added manually in the database (or via [`seed.js`](../src/modules/shared/seed.js) in a development environment).

## Key user journeys

### Customer journey: from browsing to purchase
```mermaid
sequenceDiagram
    actor Customer
    participant API as FurniCraft API
    participant DB as MongoDB

    Customer->>API: GET /products?category=..&sort=..
    API->>DB: Product.find(...)
    API-->>Customer: Product list + pagination

    Customer->>API: POST /cart/items { productId, quantity }
    API->>DB: Check stock + save a point-in-time price snapshot
    API-->>Customer: Updated cart with totals

    Customer->>API: POST /orders { billingAddress, paymentMethod }
    API->>DB: Transaction: verify price/stock, create order, clear cart
    API-->>Customer: Created order with a trackable orderNumber
```

### Admin journey: managing orders
```mermaid
sequenceDiagram
    actor Admin
    participant API as FurniCraft API

    Admin->>API: GET /admin/orders?status=pending
    API-->>Admin: List of pending orders

    Admin->>API: PATCH /admin/orders/:id/status { status: "confirmed" }
    Note over API: Validates the transition<br/>against ORDER_STATUS_TRANSITIONS
    API-->>Admin: Order with its new status + statusHistory entry
```

## Project structure (quick map)

```
src/
  app.js                     Express app assembly (middleware + routes)
  server.js                   Entry point: connects to the DB, then starts the server
  config/env.js                Loads and validates environment variables
  db/                          MongoDB connection + transaction wrapper
  models/                      Mongoose schemas (see data-model.md)
  common/                      Unified errors, shared middleware, utils, constants
  modules/
    auth/                      Register, login, current user
    products/                   Catalog browsing, categories, reviews
    cart/                       Shopping cart
    wishlist/                    Wishlist + move-to-cart
    orders/                      Checkout, order history
    admin/                        Product & order management (admin role)
    shared/                        Cross-module logic (cart totals, inventory, order numbers)
tests/                          Unit tests (node --test)
docs/                            This documentation
```

## Where to read next

- Deeper architectural detail (request flow, middleware, transactions) → [architecture.md](architecture.md)
- Functional and non-functional requirements → [requirements.md](requirements.md)
- Schemas and how they relate to each other → [data-model.md](data-model.md)
- Every API endpoint in detail → [api-reference.md](api-reference.md)
