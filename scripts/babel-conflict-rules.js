"use strict";

// `@babel/eslint-plugin` 8 removed all the rules that `index.js` still lists for
// users on v7, so there is no rule left that conflicts with Prettier. The
// version is read instead of the rules, because v8 is ESM-only and Jest cannot
// `require()` it.
const { version } = require("@babel/eslint-plugin/package.json");

exports.hasBabelConflictRules = Number(version.split(".", 1)[0]) < 8;
