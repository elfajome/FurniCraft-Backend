// Application constants
export const PAGINATION = {
    DEFAULT_LIMIT: 12,
    MAX_LIMIT: 100,
    DEFAULT_PAGE: 1
};

export const SORT_OPTIONS = {
    NEWEST: "newest",
    PRICE_ASC: "price_asc",
    PRICE_DESC: "price_desc",
    NAME_ASC: "name_asc",
    RATING_DESC: "rating_desc"
};

export const PRODUCT_STATUS = {
    ACTIVE: "active",
    DRAFT: "draft",
    ARCHIVED: "archived"
};

export const ORDER_STATUS = {
    PENDING: "pending",
    CONFIRMED: "confirmed",
    PAID: "paid",
    SHIPPED: "shipped",
    DELIVERED: "delivered",
    CANCELLED: "cancelled"
};

// Cash on delivery only for now — bank transfer / card were removed pending
// a real payment gateway integration (see docs/architecture.md).
export const PAYMENT_METHODS = {
    CASH_ON_DELIVERY: "cash_on_delivery"
};

export const PAYMENT_STATUS = {
    PENDING: "pending",
    PAID: "paid",
    FAILED: "failed"
};

export const CART = {
    DEFAULT_SHIPPING_FEE: 50,
    FREE_SHIPPING_THRESHOLD: 1000
};

export const RATE_LIMIT = {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 1000
};

export const AUTH_RATE_LIMIT = {
    WINDOW_MS: 15 * 60 * 1000, // 15 minutes
    MAX_REQUESTS: 10 // Tighter limit to slow down credential-stuffing/brute-force attempts
};

export const JWT = {
    DEFAULT_EXPIRES_IN: "1d"
};

export const ERROR_CODES = {
    VALIDATION_ERROR: "VALIDATION_ERROR",
    NOT_FOUND: "NOT_FOUND",
    UNAUTHORIZED: "UNAUTHORIZED",
    FORBIDDEN: "FORBIDDEN",
    CONFLICT: "CONFLICT",
    INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
    PRODUCT_UNAVAILABLE: "PRODUCT_UNAVAILABLE",
    INSUFFICIENT_STOCK: "INSUFFICIENT_STOCK",
    EMAIL_EXISTS: "EMAIL_EXISTS",
    INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
    EMPTY_CART: "EMPTY_CART",
    CART_ITEM_NOT_FOUND: "CART_ITEM_NOT_FOUND",
    PRICE_CHANGED: "PRICE_CHANGED",
    ACCOUNT_DISABLED: "ACCOUNT_DISABLED",
    DUPLICATE_REVIEW: "DUPLICATE_REVIEW",
    PURCHASE_REQUIRED: "PURCHASE_REQUIRED"
};

/** Relative price drift allowed between cart snapshot and checkout (1%). */
export const PRICE_CHANGE_TOLERANCE = 0.01;

export const ORDER_STATUS_TRANSITIONS = {
    pending: ["confirmed", "cancelled"],
    confirmed: ["paid", "cancelled"],
    paid: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: [],
    cancelled: []
};

export const API_RESPONSE = {
    SUCCESS: "success",
    ERROR: "error"
};