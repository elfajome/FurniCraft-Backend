import { Router } from "express";
import { validate } from "../../common/middleware/validate.js";
import { authRequired } from "../../common/middleware/auth.js";
import wishlistController from "./wishlist.controller.js";
import {
    addItemSchema,
    productIdParamSchema,
    moveToCartSchema
} from "./wishlist.validator.js";

const router = Router();

router.use(authRequired);

router.get("/", wishlistController.getWishlist);
router.post("/items", validate({ body: addItemSchema }), wishlistController.addItem);
router.delete("/items/:productId", validate({ params: productIdParamSchema }), wishlistController.removeItem);
router.post(
    "/items/:productId/move-to-cart",
    validate({ params: productIdParamSchema, body: moveToCartSchema }),
    wishlistController.moveToCart
);

export default router;
