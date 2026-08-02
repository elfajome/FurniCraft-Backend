import { AppError } from "../../common/errors/AppError.js";
import {
    CART,
    ERROR_CODES,
    ORDER_STATUS,
    PRICE_CHANGE_TOLERANCE
} from "../../common/constants.js";
import { runInTransaction } from "../../db/transaction.js";
import { sanitizeText } from "../../common/utils/sanitize.js";
import { recalcCart, generateOrderNumber } from "../shared/helpers.js";
import {
    resolveVariant,
    getUnitPrice,
    assertStockAvailable,
    decrementStock
} from "../shared/inventory.service.js";
import ordersRepository from "./orders.repository.js";

const priceChanged = (snapshot, current) => {
    if (snapshot === current) return false;
    const base = Math.max(snapshot, current, 1); // At least 1 to avoid division by zero
    return Math.abs((snapshot - current) / base) > PRICE_CHANGE_TOLERANCE;
}

const buildOrderItemsFromCart = async (cartItems, session) => {
    const orderItems = [];

    for (const line of cartItems) {
        const product = await ordersRepository.getProductById(line.productId, session);

        if (!product || product.status !== "active") {
            throw new AppError(404, ERROR_CODES.PRODUCT_UNAVAILABLE, "Product not found");
        }

        const variantDoc = product.variants?.length
            ? resolveVariant(product, line.variant || {})
            : null;

        assertStockAvailable(product, variantDoc, line.quantity);

        const currentUnitPrice = getUnitPrice(product, variantDoc);

        if (priceChanged(line.unitPriceSnapshot, currentUnitPrice)) {
            throw new AppError(
                404,
                ERROR_CODES.PRICE_CHANGED,
                "Product price has changed",
                [ // return old and new prices
                    {
                        productId: product._id.toString(),
                        oldPrice: line.unitPriceSnapshot,
                        newPrice: currentUnitPrice
                    }
                ]
            )
        }

        orderItems.push({
            productId: product._id,
            nameSnapshot: product.name,
            skuSnapshot: product.sku,
            variant: line.variant || {},
            quantity: line.quantity,
            unitPrice: currentUnitPrice,
            lineTotal: currentUnitPrice * line.quantity
        });

        decrementStock(product, variantDoc, line.quantity);
        await ordersRepository.saveProduct(product, session);
    }

    return orderItems;
}

const createOrder = async (userId, orderData, idempotencyKey) => {
    if (idempotencyKey) {
        const existing = await ordersRepository.findByIdempotencyKey(idempotencyKey);
        if (existing) {
            return existing;
        }
    }

    let created;

    await runInTransaction(async (session) => {
        const cart = await ordersRepository.getCartByUserId(userId, session);
        if (!cart?.items?.length) {
            throw new AppError(400, ERROR_CODES.EMPTY_CART, "Cart is empty");
        }
        const orderItems = await buildOrderItemsFromCart(cart.items, session);

        const subtotal = orderItems.reduce((sum, i) => sum + i.lineTotal, 0); // Sum of line totals for items in the cart
        const discountTotal = 0;
        const shippingFee =
            subtotal >= CART.FREE_SHIPPING_THRESHOLD
                ? 0
                : subtotal > 0
                    ? CART.DEFAULT_SHIPPING_FEE
                    : 0;
        const total = subtotal - discountTotal + shippingFee;

        const payload = {
            orderNumber: generateOrderNumber(),
            userId,
            status: ORDER_STATUS.PENDING,
            items: orderItems,
            billingAddress: orderData.billingAddress,
            paymentMethod: orderData.paymentMethod,
            paymentStatus: "pending",
            subtotal,
            discountTotal,
            shippingFee,
            total,
            notes: sanitizeText(orderData.notes) || "",
            idempotencyKey: idempotencyKey || undefined,
            statusHistory: [
                {
                    status: ORDER_STATUS.PENDING,
                    changedAt: new Date(),
                    changedBy: userId,
                    note: "Order placed"
                }
            ]
        };

        const result = await ordersRepository.createOrder(payload, session);
        created = result[0]; // Return the created order object from the first document in the result array
        await ordersRepository.clearCart(userId, session);
    });

    return created;
}

const getOrders = async (userId, query) => {
    return await ordersRepository.findOrdersByUserId(userId, query);
}

const getOrder = async (orderId, userId) => {
    const order = await ordersRepository.findOrderByIdAndUserId(orderId, userId);
    if (!order) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, "Order not found");
    }
    return order;
}

export default {
    createOrder,
    getOrders,
    getOrder
}