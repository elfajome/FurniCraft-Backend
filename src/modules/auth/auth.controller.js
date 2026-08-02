import authService from './auth.service.js';
import { asyncHandler, created, ok } from '../../common/utils/api.js';

const register = asyncHandler(async (req, res) => {
    const { user, token } = await authService.register(req.body);
    return created(res, { user, token }, "Registration successful");
});

const login = asyncHandler(async (req, res) => {
    const { user, token } = await authService.login(req.body);
    return ok(res, { user, token }, "Login successful");
});

const getMe = asyncHandler(async (req, res) => {
    const { user } = await authService.getMe(req.user.sub);
    return ok(res, { user }, "Get me successful");
});

const logout = asyncHandler(async (_req, res) => {
    ok(res, {}, "Logout successful");
});

export default {
    register,
    login,
    getMe,
    logout
}
