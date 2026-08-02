import { Router } from "express";
import { validate } from "../../common/middleware/validate.js";
import { authRequired } from "../../common/middleware/auth.js";
import ordersController from "./orders.controller.js";
import {
    createOrderSchema,
    getOrderSchema,
    listOrdersQuerySchema
} from "./orders.validator.js";

const router = Router();

router.use(authRequired);

router.post("/", validate({ body: createOrderSchema }), ordersController.createOrder);
router.get("/", validate({ query: listOrdersQuerySchema }), ordersController.getOrders);
router.get("/:id", validate({ params: getOrderSchema }), ordersController.getOrder);

export default router;