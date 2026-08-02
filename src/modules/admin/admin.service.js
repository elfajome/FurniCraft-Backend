import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES, ORDER_STATUS_TRANSITIONS } from "../../common/constants.js";
import { Product, Order } from "../../models/index.js";
import ordersRepository from "../orders/orders.repository.js";
import { getSkip, buildPaginationResult } from "../shared/helpers.js";

const createProduct = async (data) => Product.create(data);

const updateProduct = async (id, data) => {
    const product = await Product.findByIdAndUpdate(id, data, { new: true, runValidators: true });
    if (!product) throw new AppError(404, ERROR_CODES.NOT_FOUND, "Product not found");
    return product;
}

const listOrders = async ({ page, limit, status }) => {
    const filter = status ? { status } : {};
    const skip = getSkip(page, limit);

    const [items, totalItems] = await Promise.all([
        Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
        Order.countDocuments(filter)
    ]);

    return buildPaginationResult(items, totalItems, page, limit);
}

const updateOrderStatus = async (orderId, status, adminUserId, note) => {
    const order = await ordersRepository.findOrderById(orderId);
    if (!order) throw new AppError(404, ERROR_CODES.NOT_FOUND, "Order not found");

    const allowed = ORDER_STATUS_TRANSITIONS[order.status] || [];
    if (!allowed.includes(status)) {
        throw new AppError(
            400,
            ERROR_CODES.VALIDATION_ERROR,
            `Cannot transition from ${order.status} to ${status}`
        );
    }

    return ordersRepository.updateOrderStatus(orderId, status, adminUserId, note);
};

export default {
    createProduct,
    updateProduct,
    listOrders,
    updateOrderStatus
};