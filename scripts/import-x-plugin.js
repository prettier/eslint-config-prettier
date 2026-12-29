"use strict";

// The import-x fixture uses dependencies that need Node.js 22.18 or later.
const [major, minor] = process.versions.node.split(".").map(Number);
exports.canUseImportXPlugin = major > 22 || (major === 22 && minor >= 18);
