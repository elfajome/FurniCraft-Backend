import { Router } from "express";
import { validate } from "../../common/middleware/validate.js";
import { authRequired } from "../../common/middleware/auth.js";
import cartController from "./cart.controller.js";
import { addItemSchema, updateItemSchema, itemIdParamSchema } from "./cart.validator.js";

const router = Router();
router.use(authRequired); // All routes require authentication

router.get("/", cartController.getCart);
router.post("/items", validate({ body: addItemSchema }), cartController.addItemToCart);
router.patch("/items/:itemId", validate({ params: itemIdParamSchema, body: updateItemSchema }), cartController.updateItemInCart); // Update item quantity
router.delete("/items/:itemId", validate({ params: itemIdParamSchema }), cartController.removeItemFromCart);
router.delete("/", cartController.clearCart);

export default router;