import { Router } from "express";
import authRoutes from "../modules/auth/router.js";
import productsRoutes from "../modules/products/routes.js";
import cartRoutes from "../modules/cart/routes.js";
import wishlistRoutes from "../modules/wishlist/routes.js";
import ordersRoutes from "../modules/orders/routes.js";
import adminRoutes from "../modules/admin/admin.routes.js";

const router = Router();

router.get("/health", (_req, res) => res.json({ success: true, data: { status: "ok" } }));
router.use("/auth", authRoutes);
router.use("/products", productsRoutes);
router.use("/cart", cartRoutes);
router.use("/wishlist", wishlistRoutes);
router.use("/orders", ordersRoutes);
router.use("/admin", adminRoutes);


export default router;