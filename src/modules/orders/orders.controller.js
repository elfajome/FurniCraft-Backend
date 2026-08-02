import { asyncHandler, created, ok } from "../../common/utils/api.js";
import ordersService from "./orders.service.js";

const createOrder = asyncHandler(async (req, res) => {
    const idempotencyKey =
        req.headers["idempotency-key"] || req.headers["x-idempotency-key"];

    const order = await ordersService.createOrder(req.user.sub, req.body, idempotencyKey);
    return created(res, order);
});

const getOrders = asyncHandler(async (req, res) => {
    const result = await ordersService.getOrders(req.user.sub, {
        page: req.query.page || undefined,
        limit: req.query.limit || undefined,
        status: req.query.status || undefined
    });
    return ok(res, result);
});

const getOrder = asyncHandler(async (req, res) => {
    const order = await ordersService.getOrder(req.params.id, req.user.sub);
    return ok(res, order);
});

export default {
    createOrder,
    getOrders,
    getOrder
};