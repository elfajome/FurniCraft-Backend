import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
    calculateLineTotal,
    recalcCart,
    generateOrderNumber,
    objectIdOrThrow,
    getSkip,
    buildPaginationResult
} from "../../src/modules/shared/helpers.js";

describe("calculateLineTotal", () => {
    test("multiplies unit price by quantity", () => {
        assert.equal(calculateLineTotal(150, 3), 450);
    });
});

describe("recalcCart", () => {
    test("computes totals with no shipping fee below the free-shipping threshold when cart is empty", () => {
        const cart = { items: [] };
        recalcCart(cart);
        assert.equal(cart.subTotal, 0);
        assert.equal(cart.shippingTotal, 0);
        assert.equal(cart.grandTotal, 0);
    });

    test("applies the default shipping fee for a non-empty cart under the free-shipping threshold", () => {
        const cart = { items: [{ lineTotal: 200 }] };
        recalcCart(cart);
        assert.equal(cart.subTotal, 200);
        assert.equal(cart.shippingTotal, 50);
        assert.equal(cart.grandTotal, 250);
    });

    test("waives the shipping fee once the subtotal reaches the free-shipping threshold", () => {
        const cart = { items: [{ lineTotal: 1200 }] };
        recalcCart(cart);
        assert.equal(cart.subTotal, 1200);
        assert.equal(cart.shippingTotal, 0);
        assert.equal(cart.grandTotal, 1200);
    });

    test("never leaves totals as NaN", () => {
        const cart = { items: [{ lineTotal: 500 }, { lineTotal: 100 }] };
        recalcCart(cart);
        assert.equal(Number.isNaN(cart.grandTotal), false);
    });
});

describe("generateOrderNumber", () => {
    test("produces a well-formed, unique order number", () => {
        const a = generateOrderNumber();
        const b = generateOrderNumber();
        assert.match(a, /^FC-\d{6}-[A-Z0-9]+$/);
        assert.notEqual(a, b);
    });
});

describe("objectIdOrThrow", () => {
    test("throws a proper AppError (numeric statusCode) for an invalid id", () => {
        assert.throws(
            () => objectIdOrThrow("not-an-id", "productId"),
            (err) => {
                assert.equal(err.statusCode, 400);
                assert.equal(err.code, "VALIDATION_ERROR");
                return true;
            }
        );
    });

    test("returns the id when it is a valid ObjectId", () => {
        const id = "507f1f77bcf86cd799439011";
        assert.equal(objectIdOrThrow(id, "productId"), id);
    });
});

describe("pagination helpers", () => {
    test("getSkip computes the correct offset", () => {
        assert.equal(getSkip(1, 10), 0);
        assert.equal(getSkip(3, 10), 20);
    });

    test("buildPaginationResult shapes the response consistently", () => {
        const result = buildPaginationResult([1, 2], 25, "2", "10");
        assert.deepEqual(result, {
            items: [1, 2],
            page: 2,
            limit: 10,
            totalItems: 25,
            totalPages: 3
        });
    });
});
