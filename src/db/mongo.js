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