import { Router } from "express";
import { authRequired } from "../../common/middleware/auth.js";
import { requireRole } from "../../common/middleware/requireRole.js";
import { validate } from "../../common/middleware/validate.js";
import { uploadProductImage } from "../../common/middleware/upload.js";
import adminController from "./admin.controller.js";
import {
    createProductSchema,
    updateProductSchema,
    updateOrderStatusSchema,
    listAdminOrdersSchema,
    idParamSchema
} from "./admin.validator.js";

const router = Router();

router.use(authRequired, requireRole("admin"));

router.post(
    "/products/upload-image",
    uploadProductImage,
    adminController.uploadProductImage
);
router.post("/products", validate({ body: createProductSchema }), adminController.createProduct);
router.patch(
    "/products/:id",
    validate({ params: idParamSchema, body: updateProductSchema }),
    adminController.updateProduct
);
router.get("/orders", validate({ query: listAdminOrdersSchema }), adminController.listOrders);
router.patch(
    "/orders/:id/status",
    validate({ params: idParamSchema, body: updateOrderStatusSchema }),
    adminController.updateOrderStatus
);

export default router;
