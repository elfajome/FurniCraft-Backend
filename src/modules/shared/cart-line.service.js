import { randomUUID } from "node:crypto";
import {
    resolveVariant,
    getUnitPrice,
    assertStockAvailable,
    variantKey
} from "./inventory.service.js";
import { recalcCart, calculateLineTotal } from "./helpers.js";

export const findCartLineIndex = (items, productId, variant) => {
    const key = variantKey(variant);
    return items.findIndex((item) => item.productId.toString() === productId.toString() && variantKey(item.variant) === key);
};

/**
 * Add or merge a line on an in-memory cart document (caller saves).
 */

export const addOrMergeCartLine = (cart, product, { quantity, variant }) => {
    const variantDoc = resolveVariant(product, variant);
    assertStockAvailable(product, variantDoc, quantity); // throws if insufficient stock

    const unitPrice = getUnitPrice(product, variantDoc); // get unit price for variant
    const lineIndex = findCartLineIndex(cart.items, product._id, variant); // find existing line index

    if (lineIndex > -1) {
        const line = cart.items[lineIndex]; // existing line found
        const newQty = line.quantity + quantity;
        assertStockAvailable(product, variantDoc, newQty); // throws if insufficient stock
        line.quantity = newQty;
        line.unitPriceSnapshot = unitPrice; // 
        line.lineTotal = calculateLineTotal(unitPrice, newQty); // update line total
    } else {
        cart.items.push({ // new line
            itemId: randomUUID(),
            productId: product._id,
            variant: variant || {},
            quantity,
            unitPriceSnapshot: unitPrice,
            lineTotal: calculateLineTotal(unitPrice, quantity)
        });
    }

    return recalcCart(cart);
};