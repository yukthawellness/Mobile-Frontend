import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";

const decodeUriComponent = createRequire(import.meta.url)("../vendor/decode-uri-component-cjs");

test("the URI decoder preserves valid and malformed UTF-8 behavior", () => {
  assert.equal(decodeUriComponent("%E2%9C%93"), "✓");
  assert.equal(decodeUriComponent("%E0%A4%A"), "%E0%A4%A");
  assert.equal(decodeUriComponent("%C2"), "\uFFFD");
  assert.equal(decodeUriComponent("%FE%FF"), "\uFFFD\uFFFD");
});

test("the URI decoder handles many distinct malformed runs in one pass", () => {
  const runs = 600;
  const input = Array.from({ length: runs }, (_, index) =>
    `${"%C2%A9".repeat(index + 1)}%ED%A0%80`
  ).join("|");
  const expected = Array.from({ length: runs }, (_, index) =>
    `${"©".repeat(index + 1)}%ED%A0%80`
  ).join("|");

  assert.equal(decodeUriComponent(input), expected);
});
