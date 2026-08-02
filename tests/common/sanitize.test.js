import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { sanitizeText, sanitizeFields } from "../../src/common/utils/sanitize.js";

describe("sanitizeText", () => {
    test("strips HTML tags and trims whitespace", () => {
        assert.equal(sanitizeText("  <b>Hello</b> world  "), "Hello world");
    });

    test("passes null/undefined through as null", () => {
        assert.equal(sanitizeText(null), null);
        assert.equal(sanitizeText(undefined), null);
    });
});

describe("sanitizeFields", () => {
    test("only sanitizes the requested fields, stripping tag markup but keeping inner text", () => {
        const input = { title: "<i>Nice</i>", comment: "<b>great</b> product", rating: 5 };
        const out = sanitizeFields(input, ["title", "comment"]);
        assert.equal(out.title, "Nice");
        assert.equal(out.comment, "great product");
        assert.equal(out.rating, 5);
    });
});
