import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from "../errors/AppError.js";

export const authRequired = (req, _res, next) => { // Middleware to check if the user is authenticated
    const headerToken = req.headers?.authorization || ""; // Get token from request headers
    const token = headerToken.startsWith("Bearer ") ? headerToken.slice(7) : null; // Extract token if it starts with "Bearer "

    if (!token) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Authentication token is required')); // Return 401 if token is missing
    }

    try {
        const decoded = jwt.verify(token, env.jwtSecret); // Verify token using the secret key
        req.user = decoded; // Attach decoded user info to request object
        return next(); // Proceed to the next middleware or route handler
    } catch (error) {
        return next(new AppError(401, 'UNAUTHORIZED', 'Invalid authentication token'));
    }
};