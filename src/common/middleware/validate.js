import { AppError } from "../errors/AppError.js";
import mongoose from "mongoose";

/**
 * Validate request data using Zod schemas
 * @param {Object} schemas - Object containing query, params, and/or body schemas
 * @returns {Function} Express middleware
 */

export const validate = (schemas = {}) => { // schemas: { query, params, body }
    return (req, _res, next) => {
        const errors = [];

        // Helper function to validate ObjectId fields
        const validateObjectId = (id, fieldName) => {
            if (id && !mongoose.Types.ObjectId.isValid(id)) {
                errors.push({
                    path: fieldName,
                    message: `${fieldName.replace(/([A-Z])/g, ' $1').trim().toLowerCase()} must be a valid ObjectId`
                });
                return false;
            }
            return true;
        };

        if (schemas.query) { // Validate query parameters
            const result = schemas.query.safeParse(req.query);
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    path: `query.${issue.path.join(".")}`,
                    message: issue.message
                })));
            } else {
                // req.query = result.data; // Use the parsed and validated query data
                for (const key in req.query) delete req.query[key];
                Object.assign(req.query, result.data);

                if (req.query.categoryId) {
                    validateObjectId(req.query.categoryId, "categoryId");
                }
                if (req.query.productId) {
                    validateObjectId(req.query.productId, "productId");
                }
            }
        }

        if (schemas.params) {
            const result = schemas.params.safeParse(req.params); // Validate route parameters and check for ObjectId fields
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    path: `params.${issue.path.join(".")}`,
                    message: issue.message
                })));
            } else {
                // req.params = result.data; // Use the parsed and validated params data
                for (const key in req.params) delete req.params[key];
                Object.assign(req.params, result.data);

                if (req.params.id) validateObjectId(req.params.id, "id");
                if (req.params.productId) validateObjectId(req.params.productId, "productId");
                if (req.params.orderId) validateObjectId(req.params.orderId, "orderId");
            }
        }

        if (schemas.body) {
            const result = schemas.body.safeParse(req.body);
            if (!result.success) {
                errors.push(...result.error.issues.map((issue) => ({
                    path: `body.${issue.path.join(".")}`,
                    message: issue.message
                })));
            } else {
                // req.body = result.data; // Use the parsed and validated body data
                for (const key in req.body) delete req.body[key];
                Object.assign(req.body, result.data);

                if (req.body.categoryId) {
                    validateObjectId(req.body.categoryId, "categoryId");
                } if (req.body.productId) {
                    validateObjectId(req.body.productId, "productId");
                }
            }
        }

        if (errors.length > 0) {
            return next(new AppError(400, "VALIDATION_ERROR", "Invalid request data", errors));
        }

        return next();
    }
}

