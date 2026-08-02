import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
    resolveVariant,
    getUnitPrice,
    assertStockAvailable,
    decrementStock
} from "../../src/modules/shared/inventory.service.js";

describe("resolveVariant", () => {
    test("returns the product itself when it has no variants", () => {
        const product = { variants: [], stock: 5 };
        assert.equal(resolveVariant(product, {}), product);
    });

    test("finds a matching variant by size/color", () => {
        const variant = { size: "L", color: "black", stock: 3 };
        const product = { variants: [variant] };
        assert.equal(resolveVariant(product, { size: "L", color: "black" }), variant);
    });

    test("throws when no variant matches", () => {
        const product = { variants: [{ size: "L", color: "black", stock: 3 }] };
        assert.throws(() => resolveVariant(product, { size: "M", color: "red" }));
    });
});

describe("getUnitPrice", () => {
    test("prefers the variant's priceOverride when present", () => {
        assert.equal(getUnitPrice({ price: 100 }, { priceOverride: 120 }), 120);
    });

    test("falls back to the product price otherwise", () => {
        assert.equal(getUnitPrice({ price: 100 }, {}), 100);
        assert.equal(getUnitPrice({ price: 100 }, null), 100);
    });
});

describe("assertStockAvailable / decrementStock", () => {
    test("throws when requested quantity exceeds stock", () => {
        assert.throws(() => assertStockAvailable({ stock: 2 }, null, 5));
    });

    test("does not throw when stock is sufficient", () => {
        assert.doesNotThrow(() => assertStockAvailable({ stock: 5 }, null, 5));
    });

    test("decrements variant stock when a variant is given", () => {
        const variant = { stock: 5 };
        decrementStock({}, variant, 2);
        assert.equal(variant.stock, 3);
    });

    test("decrements product stock and never goes below zero", () => {
        const product = { stock: 1 };
        decrementStock(product, null, 5);
        assert.equal(product.stock, 0);
    });
});
