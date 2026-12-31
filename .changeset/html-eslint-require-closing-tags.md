---
"eslint-config-prettier": minor
---

Turn off `@html-eslint/require-closing-tags` (and its `html/*` alias) as a special rule, with a CLI validator for its options.

It conflicts with Prettier at its default `selfClosing: "never"` option: Prettier always writes void elements as self-closing (`<br />`, `<img />`). With `selfClosing: "always"` the rule can still be used together with Prettier.
