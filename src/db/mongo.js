// The mongodb driver's SCRAM auth handshake calls the global `crypto` (Web
// Crypto API), which some hosts (older Node runtimes, e.g. Railway's default
// Nixpacks Node image) don't expose by default — causing
// "ReferenceError: crypto is not defined" only in production, never locally
// on a newer Node. Polyfill it from Node's own `node:crypto` before mongoose
// is touched, regardless of what Node version actually ends up running.
import { webcrypto } from 'node:crypto';
if (!globalThis.crypto) globalThis.crypto = webcrypto;

import mongoose from 'mongoose';
import { env } from '../config/env.js';

export const connectMongo = async () => {
    if (!env.mongoUri) {
        throw new Error('MONGO_URI is required in environment variables');
    }

    mongoose.set('strictQuery', true);

    await mongoose.connect(env.mongoUri, {
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
        socketTimeoutMS: 45000
    });
    console.log('Connected to MongoDB');
};

export const disconnectMongo = async () => {
    await mongoose.disconnect();
};