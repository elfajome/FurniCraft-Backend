
import { Router } from "express";
import rateLimit from "express-rate-limit";
import { authRequired } from "../../common/middleware/auth.js";
import { validate } from "../../common/middleware/validate.js";
import { AUTH_RATE_LIMIT } from "../../common/constants.js";
import { registerSchema, loginSchema } from "./auth.validator.js";
import authController from "./auth.controller.js";

const router = Router();

// Tighter rate limit on credential-related endpoints to slow down brute-force attempts
const authLimiter = rateLimit({
    windowMs: AUTH_RATE_LIMIT.WINDOW_MS,
    max: AUTH_RATE_LIMIT.MAX_REQUESTS,
    message: { error: "Too many attempts, please try again later." },
    standardHeaders: true,
    legacyHeaders: false
});

router.post("/register", authLimiter, validate({ body: registerSchema }), authController.register);
router.post("/login", authLimiter, validate({ body: loginSchema }), authController.login);
router.post("/logout", authController.logout);
router.get("/me", authRequired, authController.getMe);

export default router;
