import {AppError} from "../errors/AppError.js";
import { ERROR_CODES } from "../constants.js";

export const requireRole = (...roles) => (req, _res, next) => {
    const userRoles = req.user?.roles || [];
    const allowed = roles.some(role => userRoles.includes(role));
    if (!allowed) {
        return next(new AppError(403, ERROR_CODES.FORBIDDEN, "Access forbidden"));
    }
    return next();
};