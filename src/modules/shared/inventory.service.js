import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES } from "../../common/constants.js";

export const variantKey = (variant = {}) =>
    `${variant.size ?? ""}|${variant.color ?? ""}`;

export const resolveVariant = (product, variant = {}) => {
    if (!product.variants?.length) return product; // if no variants, return null

    const match = product.variants.find( // used to find matching variant for a product 
        (v) => v.size === variant.size && v.color === variant.color // match by size and color
    );

    if (!match)
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, "Variant not found");
    return match;
}

export const getUnitPrice = (product, variantDoc) => {
    return variantDoc?.priceOverride ?? product.price;
}

export const getAvailableStock = (product, variantDoc) => { // get available stock
    return variantDoc?.stock ?? product.stock ?? 0;
}

export const assertStockAvailable = (product, variantDoc, quantity) => {
    const availableStock = getAvailableStock(product, variantDoc);
    if (availableStock < quantity)
        throw new AppError(400, ERROR_CODES.INSUFFICIENT_STOCK, "Insufficient stock");
}

export const decrementStock = (product, variantDoc, quantity) => {
    if (variantDoc) {
        variantDoc.stock -= quantity;
        return;
    }
    product.stock = Math.max(0, (product.stock ?? 0) - quantity);
}


