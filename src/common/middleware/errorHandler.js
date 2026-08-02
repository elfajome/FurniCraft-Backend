import { AppError } from '../errors/AppError.js';
import { ERROR_CODES } from '../constants.js';

export const notFound = (req, _res, next) => {
    next(new AppError(404, ERROR_CODES.NOT_FOUND, "Resource not found"));
}

// Error handling middleware
export const errorHandler = (err, req, res, _next) => {
    let statusCode = err.statusCode || 500;
    let errorCode = err.code || ERROR_CODES.INTERNAL_SERVER_ERROR;
    let message = err.message || "An unexpected error occurred";
    let details = err.details || [];
    console.error(`[${new Date().toISOString()}] Error: ${message}`, {
        method: req.method,
        path: req.path,
        statusCode,
        errorCode,
        details,
        stack: process.env.NODE_ENV === 'development' ? err.stack : undefined
    });
    const requestId = req.id || Date.now().toString(36) + Math.random().toString(36).substr(2, 5); // Generate a unique request ID if not already set in the request object 

    if (err.name === 'ValidationError') {
        statusCode = 400;
        errorCode = ERROR_CODES.VALIDATION_ERROR;
        message = "Validation failed";
        details = Object.values(err.errors).map(e => ({
            path: e.path,
            message: e.message
        }));
    }

    // Handle duplicate key errors
    if (err.code === 11000) {
        statusCode = 409;
        errorCode = ERROR_CODES.CONFLICT;
        message = "Duplicate key error";
        const field = Object.keys(err.keyPattern)[0];
        details = [{ path: field, message: `${field} already exists` }];
    }

    // Handle JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        errorCode = ERROR_CODES.UNAUTHORIZED;
        message = "Invalid token";
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        errorCode = ERROR_CODES.UNAUTHORIZED;
        message = "Token expired";
    }
    // Create error response
    const errorResponse = {
        success: false,
        error: {
            code: errorCode,
            message,
            details,
            timestamp: new Date().toISOString(),
            requestId
        }
    };

    // Hide stack trace in production
    if (process.env.NODE_ENV === 'development' && err.stack) {
        errorResponse.error.stack = err.stack;
    }

    res.status(statusCode).json(errorResponse);
};