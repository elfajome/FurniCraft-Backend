import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES } from "../../common/constants.js";
import { objectIdOrThrow, recalcCart, calculateLineTotal } from "../shared/helpers.js";
import { addOrMergeCartLine } from "../shared/cart-line.service.js";
import {
    resolveVariant,
    getUnitPrice,
    assertStockAvailable
} from "../shared/inventory.service.js";
import cartRepository from "./cart.repository.js";

const getCart = async (userId) => {
    return await cartRepository.getOrCreateCartPopulated(userId);
}

const addItem = async (userId, { productId, quantity, variant }) => {
    objectIdOrThrow(productId, "Product ID is required");
    const numericQuantity = Number(quantity);
    if (isNaN(numericQuantity) || numericQuantity <= 0) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, "Quantity must be a positive number");
    }
    const product = await cartRepository.findProductById(productId); // Find the product
    if (!product || product.status !== "active") { // Check if product exists and is active
        throw new AppError(404, ERROR_CODES.PRODUCT_UNAVAILABLE, "Product not found");
    }
    const cart = await cartRepository.getOrCreateCart(userId);
    addOrMergeCartLine(cart, product, { quantity: numericQuantity, variant: variant || {} });
    return await cartRepository.saveCart(cart);
}

const updateItem = async (userId, itemId, { quantity }) => {
    const numericQuantity = Number(quantity);
    if (isNaN(numericQuantity) || numericQuantity <= 0) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, "Quantity must be a positive number");
    }
    const cart = await cartRepository.getOrCreateCart(userId);
    const lineIndex = cart.items.findIndex(item => item.itemId === itemId);
    if (lineIndex === -1) {
        throw new AppError(404, ERROR_CODES.CART_ITEM_NOT_FOUND, "Cart item not found");
    }
    const line = cart.items[lineIndex];
    const product = await cartRepository.findProductById(line.productId);
    if (!product || product.status !== "active") {
        throw new AppError(404, ERROR_CODES.PRODUCT_UNAVAILABLE, "Product not found");
    }
    const variantDoc = resolveVariant(product, line.variant || {})
    assertStockAvailable(product, variantDoc, numericQuantity);
    const unitPrice = getUnitPrice(product, variantDoc);
    line.quantity = numericQuantity;
    line.unitPriceSnapshot = unitPrice;
    line.lineTotal = calculateLineTotal(unitPrice, numericQuantity);
    return await cartRepository.saveCart(recalcCart(cart));
}

const removeItem = async (userId, itemId) => {
    const cart = await cartRepository.getOrCreateCart(userId);
    cart.items = cart.items.filter(item => item.itemId !== itemId);
    return await cartRepository.saveCart(recalcCart(cart));
}

const clearCart = async (userId) => cartRepository.clearCart(userId);

export default {
    getCart,
    addItem,
    updateItem,
    removeItem,
    clearCart
};