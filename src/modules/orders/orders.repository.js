import { Cart, Order, Product } from "../../models/index.js";
import { getSkip, buildPaginationResult } from "../shared/helpers.js";

const findByIdempotencyKey = async (idempotencyKey) => {
    return await Order.findOne({ idempotencyKey: idempotencyKey });
};

const createOrder = async (orderData, session = null) => {
    const opts = session ? { session } : {};
    return await Order.create([orderData], opts);
};

const clearCart = async (userId, session = null) => {
    const opts = { new: true, ...(session ? { session } : {}) };
    return await Cart.findOneAndUpdate(
        { userId },
        { items: [], subTotal: 0, discountTotal: 0, shippingTotal: 0, grandTotal: 0 },
        opts
    );
}

const getCartByUserId = async (userId, session = null) => {
    const q = Cart.findOne({ userId });
    return session ? q.session(session) : q; // Add session if provided
}

const getProductById = async (productId, session = null) => {
    const q = Product.findById(productId);
    return session ? q.session(session) : q; // Add session if provided
}

const saveProduct = async (product, session = null) => {
    const opts = session ? { session } : {}; // why we use session ? because we want to save the product in the same session
    return await product.save(opts);
}

const findOrdersByUserId = async (userId, { page, limit, status }) => {
    const filter = { userId };
    if (status) filter.status = status;
    const skip = getSkip(page, limit);
    const [items, totalItems] = await Promise.all([
        Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments(filter) // Count the total number of orders
    ]);
    return buildPaginationResult(items, totalItems, page, limit);
}

const findOrderByIdAndUserId = async (orderId, userId) => {
    return await Order.findOne({ _id: orderId, userId });
}

const updateOrderStatus = async (orderId, status, changedBy, note) => {
    return await Order.findByIdAndUpdate(
        orderId,
        {
            status,
            $push: {
                statusHistory: {
                    status,
                    changedAt: new Date(),
                    changedBy,
                    note: note || ''
                }
            }
        },
        { new: true, runValidators: true }
    );
}

const findOrderById = async (orderId) => {
    return await Order.findById(orderId);
}

export default {
    findByIdempotencyKey,
    createOrder,
    clearCart,
    getCartByUserId,
    getProductById,
    saveProduct,
    findOrdersByUserId,
    findOrderByIdAndUserId,
    updateOrderStatus,
    findOrderById
};
