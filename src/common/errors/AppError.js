
export class AppError extends Error {
    constructor(statusCode, code, message, details = [], requestId = null) {
        super(message);
        this.statusCode = statusCode;
        this.code = code;
        this.details = details;
        this.requestId = requestId;
        this.timestamp = new Date().toISOString();
        Error.captureStackTrace(this, this.constructor);
    }

    toJSON() {
        return {
            success: false,
            error: {
                code: this.code,
                message: this.message,
                details: this.details,
                requestId: this.requestId,
                timestamp: this.timestamp
            }
        };
    }
}