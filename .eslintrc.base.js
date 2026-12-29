"use strict";

// This file is only used in `./.eslintrc.js` and in the tests – it’s not part
// of the eslint-config-prettier npm package.
//
// NOTE: Keep this file in sync with `./eslint.base.config.mjs`!

const config = require("./index.js");
const { hasBabelConflictRules } = require("./scripts/babel-conflict-rules");
const { canUseImportXPlugin } = require("./scripts/import-x-plugin");
const { canUseVitestPlugin } = require("./scripts/vitest-plugin");

const includeDeprecated = !process.env.ESLINT_CONFIG_PRETTIER_NO_DEPRECATED;

module.exports = {
  extends: [
    "google",
    "plugin:flowtype/recommended",
    "plugin:react/all",
    "plugin:vue/recommended",
  ],
  plugins: [
    "prettier",
    ...new Set(
      Object.keys(config.rules)
        .map((ruleName) => ruleName.split("/"))
        .flatMap((parts) => {
          if (parts.length <= 1) {
            return [];
          }
          const pluginName = parts[0];
          // The following are ESM only without eslintrc supported now, and
          // `html` is only another namespace of `@html-eslint`.
          return (!canUseImportXPlugin && pluginName === "import-x") ||
            ["@stylistic", "@vitest", "html", "unicorn", "vitest"].includes(
              pluginName
            )
            ? []
            : pluginName;
        })
    ),
  ],
  parserOptions: {
    ecmaVersion: 2018,
    sourceType: "script",
  },
  ignorePatterns: [
    // `@babel/eslint-plugin` 8 removed the rules that test-lint/@babel.js needs.
    ...(hasBabelConflictRules ? [] : ["test-lint/@babel.js"]),
    ...(canUseImportXPlugin ? [] : ["test-lint/import-x.js"]),
    ...(canUseVitestPlugin ? [] : ["test-lint/vitest.js"]),
  ],
  env: {
    es6: true,
    node: true,
  },
  rules: {
    "indent": "off",
    "linebreak-style": "off",
    "no-dupe-keys": "error",
    "no-unused-vars": "off",
    "strict": ["error", "global"],
    "prefer-spread": "off",
    "require-jsdoc": "off",
    "prettier/prettier": "error",
    // Force a conflict with eslint-plugin-prettier in test-lint/prettier.js.
    "prefer-arrow-callback": "error",
    // Force a conflict with Prettier in test-lint/flowtype.js.
    "flowtype/object-type-delimiter": ["error", "semicolon"],
    // Force a conflict with Prettier in test-lint/ft-flow.js.
    "ft-flow/object-type-delimiter": ["error", "semicolon"],
    "react/jsx-filename-extension": "off",
    "react/jsx-no-bind": "off",
    // Force a conflict with Prettier in test-lint/standard.js.
    "standard/computed-property-even-spacing": ["error", "even"],
    "unicorn/consistent-function-scoping": "off",
    "unicorn/filename-case": "off",
    "unicorn/no-array-for-each": "off",
    "unicorn/no-array-reduce": "off",
    "unicorn/no-empty-file": "off",
    "unicorn/no-nested-ternary": "off",
    "unicorn/no-null": "off",
    "unicorn/no-reduce": "off",
    "unicorn/numeric-separators-style": "off",
    "unicorn/prefer-flat-map": "off",
    "unicorn/prefer-module": "off",
    "unicorn/prefer-node-protocol": "off",
    "unicorn/prefer-optional-catch-binding": "off",
    "unicorn/prefer-spread": "off",
    "unicorn/prefer-top-level-await": "off",
    "unicorn/prevent-abbreviations": "off",
    // Force a conflict with Prettier in test-lint/babel.js.
    "object-curly-spacing": "off",
    "babel/object-curly-spacing": ["error", "never"],
    ...(hasBabelConflictRules && {
      // Force a conflict with Prettier in test-lint/@babel.js.
      "@babel/object-curly-spacing": ["error", "never"],
    }),
    // removed in ESLint v9
    "valid-jsdoc": "off",

    // The following rules were added to `eslint-plugin-unicorn`’s recommended
    // config in v60. Their fixes would rename variables, rewrite comments,
    // restructure the code published by this package or use APIs that the
    // Node.js versions this package still supports do not have, which is
    // unrelated to updating dependencies. They can be adopted in a dedicated
    // change.
    "unicorn/consistent-boolean-name": "off",
    "unicorn/name-replacements": "off",
    "unicorn/no-array-sort": "off", // `Array#toSorted` needs Node.js 20+.
    "unicorn/no-asterisk-prefix-in-documentation-comments": "off",
    "unicorn/no-computed-property-existence-check": "off", // `Object.hasOwn` needs Node.js 16.9+.
    "unicorn/prefer-await": "off",
    "unicorn/prefer-iterator-to-array": "off", // `Iterator#toArray` needs Node.js 22+.
    "unicorn/prefer-promise-try": "off",
    // The only `sort()` here sorts rule names (strings): the default order is
    // correct and deterministic, `a - b` would compare `NaN` and leave the array
    // unsorted, and `localeCompare` would depend on the ICU data. A manual string
    // comparator is rejected by `unicorn/prefer-simple-sort-comparator`.
    "unicorn/require-array-sort-compare": "off",

    // Workaround: These rules are deprecated, but added by eslint-config-google.
    // We have to exclude them when testing the flat config, but also turn them
    // off for the linting tests to pass. It’s time to get rid of eslint-config-google
    // (their GitHub repo is archived as well).
    ...(!includeDeprecated && {
      "comma-dangle": "off",
      "max-len": "off",
      "operator-linebreak": "off",
      "quotes": "off",
      "space-before-function-paren": "off",
    }),
  },
  overrides: [
    {
      files: ["test-lint/import.js"],
      parserOptions: { sourceType: "script" },
      rules: { "import/newline-after-import": ["error", { count: 2 }] },
    },
    ...(canUseImportXPlugin
      ? [
          {
            files: ["test-lint/import-x.js"],
            parserOptions: { sourceType: "script" },
            rules: { "import-x/newline-after-import": ["error", { count: 2 }] },
          },
        ]
      : []),
    {
      files: ["test-lint/@html-eslint.html"],
      extends: ["plugin:@html-eslint/recommended-legacy"],
      parser: "@html-eslint/parser",
      rules: {
        // Core rules that are meaningless for – or crash on – the HTML AST.
        "spaced-comment": "off",
        "strict": "off",
      },
    },
    {
      files: ["**/*.{ts,tsx}"],
      parser: "@typescript-eslint/parser",
    },
    {
      files: ["test-lint/{flowtype,ft-flow}.js"],
      parser: "@babel/eslint-parser",
    },
    {
      files: ["test-lint/react.js", "test-lint/@stylistic__jsx.jsx"],
      parserOptions: { ecmaFeatures: { jsx: true } },
    },
    ...(hasBabelConflictRules
      ? [
          {
            // test-lint/@babel.js covers this rule.
            files: ["test-lint/babel.js"],
            rules: {
              "@babel/object-curly-spacing": "off",
            },
          },
        ]
      : []),
    {
      files: ["test-lint/flowtype.js"],
      rules: {
        "ft-flow/object-type-delimiter": "off",
      },
    },
    {
      files: ["test-lint/ft-flow.js"],
      rules: {
        ...Object.fromEntries(
          Object.keys(
            require("eslint-plugin-flowtype").configs.recommended.rules
          ).map((rule) => [rule, "off"])
        ),
        "flowtype/object-type-delimiter": "off",
      },
    },
    {
      files: ["**/*.d.ts"],
      rules: {
        strict: "off",
      },
    },
    {
      files: ["**/*.d.ts", "**/*.mjs"],
      parserOptions: {
        ecmaVersion: 2020,
        sourceType: "module",
      },
    },
  ],
  settings: {
    react: {
      version: "16",
    },
  },
};
