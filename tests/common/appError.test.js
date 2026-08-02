import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { AppError } from "../../src/common/errors/AppError.js";

describe("AppError", () => {
    test("carries statusCode/code/message and serializes to the standard error envelope", () => {
        const err = new AppError(404, "NOT_FOUND", "Product not found", [], "req-1");
        assert.equal(err.statusCode, 404);
        assert.equal(err.code, "NOT_FOUND");
        assert.equal(err.message, "Product not found");

        const json = err.toJSON();
        assert.equal(json.success, false);
        assert.equal(json.error.code, "NOT_FOUND");
        assert.equal(json.error.message, "Product not found");
        assert.equal(json.error.requestId, "req-1");
    });
});
