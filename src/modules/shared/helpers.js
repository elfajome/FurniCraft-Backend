import mongoose from "mongoose";
import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES, CART } from "../../common/constants.js";

export const objectIdOrThrow = (id, field) => {
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, `${field} must be a valid ObjectId`);
    }
    return id;
}

export const recalcCart = (cart) => {
    cart.subTotal = cart.items.reduce((total, item) => total + item.lineTotal, 0);
    cart.discountTotal = 0;
    cart.shippingTotal = cart.subTotal > 0
        ? (cart.subTotal >= CART.FREE_SHIPPING_THRESHOLD ? 0 : CART.DEFAULT_SHIPPING_FEE)
        : 0;

    cart.grandTotal = cart.subTotal - cart.discountTotal + cart.shippingTotal;
    return cart;
}


export const generateOrderNumber = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 6).toUpperCase();
    return `FC-${year}${month}${day}-${random}`;
}


export const calculateLineTotal = (unitPrice, quantity) => {
    return unitPrice * quantity;
}

export const getSkip = (page, limit) => (page - 1) * limit;

export const buildPaginationResult = (items, totalItems, page, limit) => ({
    items,
    page: Number(page),
    limit: Number(limit),
    totalItems,
    totalPages: Math.ceil(totalItems / limit) || 0
});
