---
"eslint-config-prettier": patch
---

Fix the CLI helper tool crashing on ESLint 10 when `ESLINT_USE_FLAT_CONFIG=true` is set. ESLint 10 removed the `FlatESLint` export, since `ESLint` always uses flat config there.
