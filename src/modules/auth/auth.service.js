import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { AppError } from "../../common/errors/AppError.js";
import { ERROR_CODES } from "../../common/constants.js";
import { env } from "../../config/env.js";
import authRepository from "./auth.repository.js";

const signToken = (user) => {
    const payload = {
        sub: user._id.toString(),
        email: user.email,
        roles: user.roles
    }
    const token = jwt.sign(payload, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
    return token;
};

const register = async (userData) => {
    const existingUser = await authRepository.findUserByEmail(userData.email);
    if (existingUser) {
        throw new AppError(400, ERROR_CODES.EMAIL_EXISTS, "User already exists");
    }
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    const user = await authRepository.create({
        ...userData,
        email: userData.email.toLowerCase(),
        password: hashedPassword
    });
    return {
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            roles: user.roles
        },
        token: signToken(user)
    }
};

const login = async (credentials) => {
    const user = await authRepository.findUserByEmail(credentials.email);
    if (!user) {
        throw new AppError(401, ERROR_CODES.INVALID_CREDENTIALS, "Invalid email or password");
    }
    if (!user.isActive) {
        throw new AppError(403, ERROR_CODES.ACCOUNT_DISABLED, "Account is inactive");
    }
    const isPasswordValid = await bcrypt.compare(credentials.password, user.password);
    if (!isPasswordValid) {
        throw new AppError(401, ERROR_CODES.UNAUTHORIZED, "Invalid password");
    }
    return {
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            roles: user.roles
        },
        token: signToken(user)
    }
};

const getMe = async (userId) => {
    const user = await authRepository.findById(userId);
    if (!user) {
        throw new AppError(404, ERROR_CODES.NOT_FOUND, "User not found");
    }
    return {
        user: {
            id: user._id,
            name: user.name,
            email: user.email,
            roles: user.roles,
            isActive: user.isActive,
            createdAt: user.createdAt
        }
    };
};

export default { register, login, getMe };