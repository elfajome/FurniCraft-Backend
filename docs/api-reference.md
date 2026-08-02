# API Reference

> Part of the [FurniCraft documentation](README.md). See [architecture.md](architecture.md) for how requests are processed, and [data-model.md](data-model.md) for entity shapes.

## Basics

- **Base URL**: `http://localhost:5000/api/v1` (or your `PORT`/domain in production).
- **Health check** (outside `/api/v1`): `GET /health`.
- **Authentication**: send `Authorization: Bearer <token>` for routes that require login (marked 🔒 below). The token comes from the `/auth/register` or `/auth/login` response.
- **Admin**: routes marked 🔒👑 require a token for a user whose `roles` includes `"admin"`.
- **Pagination**: any route that supports it accepts `page` (default `1`) and `limit`, and returns:
  ```json
  { "items": [...], "page": 1, "limit": 12, "totalItems": 42, "totalPages": 4 }
  ```

### Response envelope

Success:
```json
{ "success": true, "data": { }, "message": "..." }
```

Error (see [`AppError`](../src/common/errors/AppError.js) and [`errorHandler.js`](../src/common/middleware/errorHandler.js)):
```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "...",
    "details": [{ "path": "body.email", "message": "Invalid email" }],
    "requestId": "...",
    "timestamp": "..."
  }
}
```

### Possible error codes

| Code | HTTP | Occurs when |
| --- | --- | --- |
| `VALIDATION_ERROR` | 400 | Zod validation failure, or an invalid ObjectId |
| `UNAUTHORIZED` | 401 | Missing/invalid/expired token, or wrong login password |
| `INVALID_CREDENTIALS` | 401 | Email not registered at login |
| `FORBIDDEN` | 403 | Missing the required role |
| `ACCOUNT_DISABLED` | 403 | `isActive: false` |
| `PURCHASE_REQUIRED` | 403 | Trying to review a product that wasn't purchased |
| `NOT_FOUND` | 404 | Resource doesn't exist |
| `PRODUCT_UNAVAILABLE` | 404 | Product doesn't exist or isn't `active` |
| `PRICE_CHANGED` | 404 | A product's price drifted more than 1% since it was added to the cart |
| `CART_ITEM_NOT_FOUND` | 404 | `itemId` doesn't exist in the user's cart |
| `CONFLICT` | 409 | Duplicate unique key (email, slug, etc.) |
| `EMAIL_EXISTS` | 400 | Email already in use at registration |
| `DUPLICATE_REVIEW` | 409 | A second review for the same product by the same user |
| `INSUFFICIENT_STOCK` | 400 | Requested quantity exceeds available stock |
| `EMPTY_CART` | 400 | Trying to create an order from an empty cart |
| `INTERNAL_SERVER_ERROR` | 500 | Unexpected error |

---

## Auth

> Module source: [`src/modules/auth`](../src/modules/auth)

### POST /auth/register
Create a new account (always with the `customer` role).

**Body** ([`registerSchema`](../src/modules/auth/auth.validator.js)):
| Field | Type | Constraints |
| --- | --- | --- |
| `name` | string | Minimum 3 characters |
| `email` | string | Valid email |
| `password` | string | Minimum 6 characters |

**201 response**:
```json
{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "...", "roles": ["customer"] }, "token": "eyJ..." }, "message": "Registration successful" }
```

**Errors**: `EMAIL_EXISTS` (400).

> ⚠️ Rate-limited to 10 attempts / 15 minutes per IP (`AUTH_RATE_LIMIT`).

### POST /auth/login
**Body** ([`loginSchema`](../src/modules/auth/auth.validator.js)): `{ email, password }`.

**200 response**: same shape as registration (`{ user, token }`).

**Errors**: `INVALID_CREDENTIALS` (401, email not found), `UNAUTHORIZED` (401, wrong password), `ACCOUNT_DISABLED` (403).

> ⚠️ Same 10 attempts / 15 minutes limit.

### POST /auth/logout
Requires no token, and does nothing meaningful server-side (stateless JWT) — the client is responsible for discarding the token locally. **200 response** with an empty payload.

### GET /auth/me 🔒
Returns the current user's data, resolved from the token.

**200 response**:
```json
{ "success": true, "data": { "user": { "id": "...", "name": "...", "email": "...", "roles": [...], "isActive": true, "createdAt": "..." } } }
```

---

## Products

> Module source: [`src/modules/products`](../src/modules/products)

### GET /products
Browse products (only `status: "active"`).

**Query** ([`getProductsQuerySchema`](../src/modules/products/products.validator.js)):
| Field | Type | Default |
| --- | --- | --- |
| `search` | string (searches name/description/tags) | — |
| `category` | ObjectId | — |
| `minPrice`, `maxPrice` | number | — |
| `sort` | `newest\|price_asc\|price_desc\|name_asc\|rating_desc` | `newest` |
| `page` | positive int | `1` |
| `limit` | positive int (max 100) | `12` |

**200 response**: a paginated result of `Product` items (with `categoryId` populated to `name`/`slug`).

### GET /products/categories
All categories, sorted alphabetically. No token required, no filtering.

### GET /products/:id
Looks up by `slug` or `ObjectId`. **Errors**: `NOT_FOUND` (404).

### GET /products/:id/related
Products from the same category (excluding the product itself), limited by `limit` (default 8).

### GET /products/:id/reviews
Only the product's approved reviews (`isApproved: true`), with the author's name/email.

### POST /products/:id/reviews 🔒
Write a review — **requires that the user actually purchased the product** (an order with status `confirmed`/`paid`/`shipped`/`delivered`).

**Body** ([`reviewSchema`](../src/modules/products/products.validator.js)): `{ rating: 1-5, title: 2-100 chars, comment: 5-1000 chars }`.

**Errors**: `PURCHASE_REQUIRED` (403), `DUPLICATE_REVIEW` (409).

**Side effect**: automatically updates the product's `ratingAverage`/`ratingCount`.

---

## Cart

> Module source: [`src/modules/cart`](../src/modules/cart) — 🔒 every route requires login

### GET /cart
Returns the current user's cart (an empty cart is auto-created if none exists).

### POST /cart/items
Add/merge an item. If the same product + same variant already exists, the quantity is merged instead of creating a new line.

**Body** ([`addItemSchema`](../src/modules/cart/cart.validator.js)):
```json
{ "productId": "...", "quantity": 1, "variant": { "size": "L", "color": "black" } }
```
`variant` is optional — only required if the product has variants defined.

**Errors**: `PRODUCT_UNAVAILABLE` (404), `INSUFFICIENT_STOCK` (400), `VALIDATION_ERROR` (400, variant not found).

### PATCH /cart/items/:itemId
Update the quantity of an existing line (`itemId` is the line's UUID, not `productId`).

**Body**: `{ "quantity": number }`. **Errors**: `CART_ITEM_NOT_FOUND` (404), `INSUFFICIENT_STOCK` (400).

### DELETE /cart/items/:itemId
Remove a line from the cart, and recompute the totals.

### DELETE /cart
Clear the entire cart.

---

## Wishlist

> Module source: [`src/modules/wishlist`](../src/modules/wishlist) — 🔒 every route requires login

### GET /wishlist
The list of saved products (with each product's details populated).

### POST /wishlist/items
**Body**: `{ "productId": "..." }`. No duplicates — if the product is already present, it isn't added again.

### DELETE /wishlist/items/:productId
Remove a product from the wishlist.

### POST /wishlist/items/:productId/move-to-cart
Moves the product from the wishlist to the cart **as a single operation** (inside a transaction): adds it to the cart using the same logic as `POST /cart/items`, then removes it from the wishlist.

**Body** ([`moveToCartSchema`](../src/modules/wishlist/wishlist.validator.js)): `{ "quantity"?: number, "variant"?: { size, color } }` (quantity defaults to `1`).

**200 response**: `{ cart, wishlist }` — both updated documents together.

---

## Orders

> Module source: [`src/modules/orders`](../src/modules/orders) — 🔒 every route requires login

### POST /orders
Converts the current cart into an order. **The entire operation runs inside a single transaction**: verifying every product's availability, stock, and price, decrementing stock, creating the order, then clearing the cart.

**Optional header**: `Idempotency-Key: <any client-supplied unique string>` — if the same checkout request is resent with the same key (e.g. due to a network retry), the same previously-created order is returned instead of creating a duplicate.

**Body** ([`createOrderSchema`](../src/modules/orders/orders.validator.js)):
```json
{
  "billingAddress": {
    "firstName": "...", "lastName": "...", "company": "optional",
    "country": "...", "city": "...", "province": "...", "street": "...", "zipCode": "...",
    "phone": "+20...", "email": "..."
  },
  "paymentMethod": "cash_on_delivery",
  "notes": "optional, up to 500 characters"
}
```

> Cash on delivery is the only payment method for now; `paymentMethod` defaults to it even if omitted, and any other value is rejected. Bank transfer / card were removed pending a real payment gateway integration.

**201 response**: the full `Order` object (`orderNumber`, `items`, `subtotal`, `shippingFee`, `total`, `status: "pending"`, `statusHistory`).

**Errors**: `EMPTY_CART` (400), `PRODUCT_UNAVAILABLE` (404, a product is no longer `active`), `INSUFFICIENT_STOCK` (400), `PRICE_CHANGED` (404, with the old/new price in `details`).

**Shipping**: free when `subtotal ≥ CART.FREE_SHIPPING_THRESHOLD` (1000 by default), otherwise `CART.DEFAULT_SHIPPING_FEE` (50 by default). See [`constants.js`](../src/common/constants.js).

### GET /orders
The current user's own order history only.

**Query** ([`listOrdersQuerySchema`](../src/modules/orders/orders.validator.js)): `page`, `limit` (max 50, default 10), optional `status`.

### GET /orders/:id
Order details — **only if it belongs to the current user** (`findOrderByIdAndUserId`), otherwise `NOT_FOUND` (doesn't leak whether other users' orders exist).

---

## Admin

> Module source: [`src/modules/admin`](../src/modules/admin) — 🔒👑 login + `admin` role

### POST /admin/products/upload-image
Uploads a single product image and returns its public URL. Intended to be called first, with the returned `url` then included in the `images` array of `POST /admin/products` or `PATCH /admin/products/:id`.

**Request**: `multipart/form-data` with one field named `image` (JPEG/PNG/WEBP/GIF, max 5MB). Handled by [`multer`](../src/common/middleware/upload.js), which writes the file to disk under `uploads/products/` with a generated filename (never trusts the original filename) and is served back publicly at `GET /uploads/products/:filename` (mounted in [`app.js`](../src/app.js), outside `/api/v1`).

**201 response**: `{ "url": "http://localhost:5000/uploads/products/<generated-name>.png" }`.

**Errors**: `VALIDATION_ERROR` (400 — wrong file type, file too large, or no file sent).

> The uploads directory is local disk storage, gitignored, and not backed up — fine for development, but swap for object storage (S3 or similar) before relying on it in production.

### POST /admin/products
Create a new product directly.

**Body** ([`createProductSchema`](../src/modules/admin/admin.validator.js)): includes `name`, `slug`, `sku`, `categoryId`, `price`, and optional `variants` (each: `variantId`, `size?`, `color?`, `stock`, `priceOverride?`), and `status` (defaults to `active`).

### PATCH /admin/products/:id
Partial update (`createProductSchema.partial()` — every field optional). **Errors**: `NOT_FOUND` (404).

### GET /admin/orders
All orders (across all users), with `status` filtering and pagination (max 100).

### PATCH /admin/orders/:id/status
Change an order's status, **according to the state machine** described in [data-model.md](data-model.md#order-status-state-machine).

**Body** ([`updateOrderStatusSchema`](../src/modules/admin/admin.validator.js)): `{ "status": "confirmed", "note"?: "up to 300 characters" }`.

**Errors**: `NOT_FOUND` (404), `VALIDATION_ERROR` (400, disallowed transition — the message explains "Cannot transition from X to Y").

**Side effect**: appends a new entry to `statusHistory` with the new status, timestamp, and who changed it.

---

## Practical examples (curl)

```bash
# Register an account
curl -X POST http://localhost:5000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Ahmed","email":"ahmed@example.com","password":"secret123"}'

# Add a product to the cart (after extracting the token from the response above)
curl -X POST http://localhost:5000/api/v1/cart/items \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -d '{"productId":"<PRODUCT_ID>","quantity":2}'

# Check out
curl -X POST http://localhost:5000/api/v1/orders \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Idempotency-Key: order-2026-08-02-001" \
  -d '{
    "billingAddress": {
      "firstName":"Ahmed","lastName":"Ali","country":"Egypt","city":"Cairo",
      "province":"Cairo","street":"123 Test St","zipCode":"12345",
      "phone":"+201234567890","email":"ahmed@example.com"
    },
    "paymentMethod":"cash_on_delivery"
  }'
```
