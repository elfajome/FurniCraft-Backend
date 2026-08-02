import dotenv from 'dotenv';

dotenv.config();

const nodeEnv = process.env.NODE_ENV || 'development';

export const env = {
    nodeEnv,
    isProduction: nodeEnv === "production",
    port: Number(process.env.PORT || 5000),
    mongoUri: process.env.MONGO_URI,
    jwtSecret: process.env.JWT_SECRET || "dev-secret",
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || "12h",
    clientOrigin: process.env.CLIENT_ORIGIN || "http://localhost:3000"
};

export const validateConfig = () => {
    if (!env.mongoUri) {
        throw new Error("MONGO_URI is not defined in environment variables");
    }
    if (env.isProduction && (!env.jwtSecret || env.jwtSecret === "dev-secret")) {
        throw new Error("JWT_SECRET is not defined in environment variables for production");
    }
};





