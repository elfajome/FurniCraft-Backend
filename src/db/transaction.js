
/**
 * Runs callback inside a MongoDB transaction when supported (replica set).
 * Falls back to a non-transactional run on standalone dev instances.
 */


export const runInTransaction = async (callback) => {
    const mongoose = (await import("mongoose")).default; // Lazy load to avoid circular dependency with db.js
    const session = await mongoose.startSession();

    try {
        let result;
        try {
            await session.withTransaction(async () => {
                result = await callback(session);
            });
            return result;
        } catch (error) {
            const message = error?.message || "";
            const noTxn = message.includes("replica set") ||
                message.includes("not connected") ||
                message.includes("transaction numbers") ||
                message.includes("transactions are not supported") ||
                error.code === 20;
            if (!noTxn) {
                throw error;
            }
            result = await callback(null); // Run without transaction
            return result;
        }
    } finally {
        await session.endSession();
    }
}
