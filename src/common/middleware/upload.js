import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { randomUUID } from "node:crypto";
import multer from "multer";
import { AppError } from "../errors/AppError.js";
import { ERROR_CODES } from "../constants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// src/common/middleware -> project root, then uploads/products
export const UPLOADS_ROOT = path.join(__dirname, "..", "..", "..", "uploads");
export const PRODUCT_IMAGES_DIR = path.join(UPLOADS_ROOT, "products");

fs.mkdirSync(PRODUCT_IMAGES_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PRODUCT_IMAGES_DIR),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${randomUUID()}${ext}`);
    }
});

const fileFilter = (_req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
        return cb(new AppError(400, ERROR_CODES.VALIDATION_ERROR, "Only JPEG, PNG, WEBP, or GIF images are allowed"));
    }
    cb(null, true);
};

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE_BYTES }
});

/**
 * Handles a single `image` field upload for product images.
 * Wraps multer so its errors (wrong type, too large, ...) surface through
 * the app's standard AppError -> errorHandler flow instead of a raw 500.
 */
export const uploadProductImage = (req, res, next) => {
    upload.single("image")(req, res, (err) => {
        if (err instanceof multer.MulterError) {
            return next(new AppError(400, ERROR_CODES.VALIDATION_ERROR, err.message));
        }
        if (err) return next(err);
        next();
    });
};
