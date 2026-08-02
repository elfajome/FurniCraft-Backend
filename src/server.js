import app from './app.js';
import { connectMongo, disconnectMongo } from "./db/mongo.js";
import { env, validateConfig } from "./config/env.js";

let server;

const shutdown = async (signal) => {
    console.log(`Received ${signal}. Shutting down gracefully...`);
    if (server) {
        await new Promise((resolve) => server.close(resolve));
    }
    await disconnectMongo();
    process.exit(0);
}

const boot = async () => {
    validateConfig();
    await connectMongo();

    server = app.listen(env.port, () => {
        console.log(`API base: http://localhost:${env.port}/api/v1`);
        console.log(`Health: http://localhost:${env.port}/health`);
    });

    // Handle graceful shutdown
    process.on('SIGINT', () => shutdown('SIGINT')); // Handle Ctrl+C
    process.on('SIGTERM', () => shutdown('SIGTERM')); // Handle termination signals
}

boot().catch(async (err) => {
    console.error("Failed to start server:", err);
    await disconnectMongo().catch(() => {}); 
    process.exit(1); // Exit with failure code 1
});
