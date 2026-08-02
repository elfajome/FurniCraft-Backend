import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from "express-mongo-sanitize";
import cookieParser from 'cookie-parser';
import { randomUUID } from "node:crypto";
import { env } from "./config/env.js";
import { RATE_LIMIT } from "./common/constants.js";
import { errorHandler, notFound } from './common/middleware/errorHandler.js';
import { UPLOADS_ROOT } from "./common/middleware/upload.js";
import routes from "./routes/index.js";

// Create Express app
const app = express();

// Security middleware
app.use(helmet({
    // Uploaded product images are public assets meant to be loaded cross-origin
    // (e.g. <img> tags on the storefront running on a different port/domain).
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));

const corsOptions = {
    origin: env.clientOrigin === "*" ? true : env.clientOrigin, // Allow requests from this origin
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"], // Allowed HTTP methods
    allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id", "X-Guest-Token", "Idempotency-Key"], // Allowed headers
    credentials: true // Allow cookies to be sent with requests
};
app.use(cors(corsOptions));

// Rate limiting
const limiter = rateLimit({
    windowMs: RATE_LIMIT.WINDOW_MS,
    max: RATE_LIMIT.MAX_REQUESTS,
    message: { error: "Too many requests, please try again later." },
    standardHeaders: true,
    legacyHeaders: false
});
app.use(limiter);

// Request ID middleware
app.use((req, _res, next) => {
    req.id = req.headers["x-request-id"] || randomUUID();
    next();
});

// Body parsing
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(cookieParser());

// Security middleware
// app.use(mongoSanitize());
app.use((req, res, next) => {
    if (req.body) mongoSanitize.sanitize(req.body);
    if (req.params) mongoSanitize.sanitize(req.params);
    if (req.query) mongoSanitize.sanitize(req.query); 
    next();
});

// Logging 
app.use(morgan('combined'));

// Static hosting for uploaded product images (see common/middleware/upload.js)
app.use("/uploads", express.static(UPLOADS_ROOT));

// API routes
app.use("/api/v1", routes);

// Health check
app.get("/health", (_req, res) => {
    res.json({
        success: true,
        data: {
            status: "ok",
            timestamp: new Date().toISOString(),
            version: process.env.npm_package_version || "1.0.0"
        }
    });
});

// 404 handler
app.use(notFound);

// Error handling middleware
app.use(errorHandler);

export default app;