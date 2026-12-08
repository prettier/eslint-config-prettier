"use strict";

// `@vitest/eslint-plugin` needs `structuredClone` (Node.js 17+), and none of its
// releases support Node.js 16.
exports.canUseVitestPlugin = typeof structuredClone === "function";
