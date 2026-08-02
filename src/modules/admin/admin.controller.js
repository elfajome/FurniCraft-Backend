import { asyncHandler, ok, created } from "../../common/utils/api.js";
import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES } from "../../common/constants.js";
import adminService from "./admin.service.js";

const createProduct = asyncHandler(async (req, res) => {
    const product = await adminService.createProduct(req.body);
    return created(res, product);
});

const updateProduct = asyncHandler(async (req, res) => {
    const product = await adminService.updateProduct(req.params.id, req.body);
    return ok(res, product);
});

const listOrders = asyncHandler(async (req, res) => {
    const result = await adminService.listOrders({
        page: req.query.page,
        limit: req.query.limit,
        status: req.query.status
    });
    return ok(res, result);
});

const updateOrderStatus = asyncHandler(async (req, res) => {
    const order = await adminService.updateOrderStatus(
        req.params.id,
        req.body.status,
        req.user.sub,
        req.body.note
    );
    return ok(res, order);
});

const uploadProductImage = asyncHandler(async (req, res) => {
    if (!req.file) {
        throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, "Image file is required");
    }
    const url = `${req.protocol}://${req.get("host")}/uploads/products/${req.file.filename}`;
    return created(res, { url });
});

export default {
    createProduct,
    updateProduct,
    listOrders,
    updateOrderStatus,
    uploadProductImage
};