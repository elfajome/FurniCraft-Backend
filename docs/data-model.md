# Data Model

> Part of the [FurniCraft documentation](README.md). All schemas live in [`src/models/`](../src/models).

## Entity Relationship Diagram

```mermaid
erDiagram
    User ||--o| Cart : "owns"
    User ||--o| Wishlist : "owns"
    User ||--o{ Order : "places"
    User ||--o{ Review : "writes"
    Category ||--o{ Product : "categorizes"
    Product ||--o{ Review : "is reviewed by"
    Product ||--o{ CartItem : "appears in"
    Product ||--o{ OrderItem : "appears in"
    Product ||--o{ WishlistItem : "appears in"
    Cart ||--o{ CartItem : "contains"
    Order ||--o{ OrderItem : "contains"
    Wishlist ||--o{ WishlistItem : "contains"

    User {
        string name
        string email UK
        string password
        string_array roles
        boolean isActive
    }
    Category {
        string name
        string slug UK
        boolean isActive
    }
    Product {
        string name
        string slug UK
        string sku UK
        ObjectId categoryId FK
        number price
        number stock
        array variants
        string status "active|draft|archived"
        number ratingAverage
        number ratingCount
    }
    Cart {
        ObjectId userId FK "unique"
        number subTotal
        number discountTotal
        number shippingTotal
        number grandTotal
    }
    Wishlist {
        ObjectId userId FK "unique"
    }
    Order {
        string orderNumber UK
        ObjectId userId FK
        string status "pending|confirmed|paid|shipped|delivered|cancelled"
        string paymentMethod
        string paymentStatus "pending|paid|failed"
        number subtotal
        number shippingFee
        number total
        string idempotencyKey UK
        array statusHistory
    }
    Review {
        ObjectId productId FK
        ObjectId userId FK
        number rating "1-5"
        string comment
        boolean isApproved
    }
```

> **Note**: `CartItem`, `OrderItem`, and `WishlistItem` are not standalone Mongo models with their own collections — they are subdocuments embedded inside `Cart`/`Order`/`Wishlist` respectively. They appear here as separate entities purely to make the relationship clear.

## Model details

### [`User`](../src/models/userSchema.js)
The core account (customer or admin, depending on `roles`).

| Field | Type | Notes |
| --- | --- | --- |
| `name` | String | Required |
| `email` | String | Required, unique, `lowercase`, indexed |
| `password` | String | Required — **hashed with bcrypt** before save (done in `auth.service.js`, not a model-level hook) |
| `roles` | [String] | Defaults to `["customer"]` |
| `isActive` | Boolean | Defaults to `true` — disabling an account blocks login (`ACCOUNT_DISABLED`) |

### [`Category`](../src/models/categorySchema.js)
A simple category (`name`, unique `slug`, `isActive`).

### [`Product`](../src/models/productSchema.js)
| Field | Type | Notes |
| --- | --- | --- |
| `slug`, `sku` | String | Both unique; the product lookup accepts either (`findProductBySlugOrId`) |
| `categoryId` | ObjectId → `Category` | Required, indexed |
| `variants` | [VariantSchema] | Subdocument without its own `_id` (`{ variantId, size, color, stock, priceOverride }`) — a product can have zero or more |
| `price` | Number | Base price; overridden by `variant.priceOverride` when present (`getUnitPrice` in [`inventory.service.js`](../src/modules/shared/inventory.service.js)) |
| `stock` | Number | Total stock — only used for products **without** variants; products with variants have each variant's stock checked individually |
| `status` | enum | `active` (visible to customers) / `draft` / `archived` |
| `ratingAverage`, `ratingCount` | Number | Auto-updated after every review via `updateProductRating` (an aggregation over `Review`) |

Compound indexes for performance: `{categoryId, price}`, `{ratingAverage: -1}`, `{isFeatured, isNewArrival}`.

### [`Cart`](../src/models/cartSchema.js)
One cart per user (`userId` unique). Each `item` inside it:

| Field | Notes |
| --- | --- |
| `itemId` | A UUID generated at add time — this is the identifier used by `PATCH/DELETE /cart/items/:itemId` (not `productId`, since the same product with a different variant is a different line) |
| `productId` | Stored as a plain reference (no name/price snapshot on write, unlike `Order`) |
| `unitPriceSnapshot` | Price at the moment it was added — used later to detect a price change at checkout |
| `lineTotal` | `unitPriceSnapshot × quantity`, recomputed on every change |

`subTotal`/`shippingTotal`/`grandTotal` at the cart level are all recomputed by [`recalcCart`](../src/modules/shared/helpers.js) after any change.

On read (`GET /cart`, and the response of every cart mutation), `items.productId` is populated with `name`/`images`/`slug`/`price` (`CART_PRODUCT_POPULATE` in [`cart.repository.js`](../src/modules/cart/cart.repository.js)) so a client can render a cart line without a second product lookup. This populate only happens on the response — the internal read-modify-write path (`addItem`/`updateItem`/`removeItem`) always works with the raw, unpopulated document, since the cart-line merge logic compares `productId.toString()`.

### [`Order`](../src/models/orderSchema.js)
| Field | Notes |
| --- | --- |
| `orderNumber` | Generated in the form `FC-YYMMDD-XXXXXX` by `generateOrderNumber()` |
| `items` | Subdocuments with a **full snapshot** (`nameSnapshot`, `skuSnapshot`, `unitPrice`, `lineTotal`) — the order is unaffected if the product's name/price changes later |
| `status` | enum: `pending → confirmed → paid → shipped → delivered`, or `cancelled` from any early state — see the state diagram below |
| `paymentStatus` | Separate from `status`: `pending`/`paid`/`failed` |
| `idempotencyKey` | Unique and `sparse` (allows many documents without this field) — prevents a duplicate order if the same checkout request is accidentally resent |
| `statusHistory` | A full log of every status change (who changed it, when, and why) |

Index `{userId, createdAt: -1}` to speed up "my order history" sorted newest-first.

### [`Wishlist`](../src/models/wishlistSchema.js)
One list per user (`userId` unique), containing only `productIds: [ObjectId]` — no price/variant details stored (unlike the cart), since it's just a "save for later" bookmark, not a price commitment.

### [`Review`](../src/models/reviewSchema.js)
| Field | Notes |
| --- | --- |
| `rating` | 1 to 5 |
| `isApproved` | Defaults to `true` (there is currently no manual moderation flow that would flip it to `false`) |

Compound unique index `{productId, userId}` — prevents more than one review from the same user on the same product at the database level itself (a second line of defense alongside the programmatic `DUPLICATE_REVIEW` check).

## Order Status State Machine

The single source of truth for these transitions is `ORDER_STATUS_TRANSITIONS` in [`constants.js`](../src/common/constants.js), enforced in [`admin.service.updateOrderStatus`](../src/modules/admin/admin.service.js) before any update.

```mermaid
stateDiagram-v2
    [*] --> pending: order created
    pending --> confirmed
    pending --> cancelled
    confirmed --> paid
    confirmed --> cancelled
    paid --> shipped
    paid --> cancelled
    shipped --> delivered
    delivered --> [*]
    cancelled --> [*]
```

For example, you cannot jump directly from `pending` to `shipped`, or move `delivered` to any other state — any such attempt is rejected with a `400 VALIDATION_ERROR` before it ever reaches the database. `runValidators: true` on the `findByIdAndUpdate` call is also a last line of defense that prevents writing any value outside the model's enum.
