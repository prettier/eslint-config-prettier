// This file is only used in `./eslint.config.js` and in the tests – it’s not part
// of the eslint-config-prettier npm package.
//
// NOTE: Keep this file in sync with `./.eslintrc.base.js`!

import { createRequire } from "node:module";

import babelNew from "@babel/eslint-plugin";
import { fixupPluginRules } from "@eslint/compat";
import stylistic from "@stylistic/eslint-plugin";
import stylisticJs from "@stylistic/eslint-plugin-js";
import stylisticJsx from "@stylistic/eslint-plugin-jsx";
import stylisticTs from "@stylistic/eslint-plugin-ts";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import standard from "eslint-plugin-standard";
import babelOld from "eslint-plugin-babel";
import flowtype from "eslint-plugin-flowtype";
import ftFlow from "eslint-plugin-ft-flow";
import google from "eslint-config-google";
import html from "@html-eslint/eslint-plugin";
import importPlugin from "eslint-plugin-import";
import prettier from "eslint-plugin-prettier/recommended";
import react from "eslint-plugin-react";
import unicorn from "eslint-plugin-unicorn";
import vue from "eslint-plugin-vue";
import globals from "globals";
import * as hermesEslint from "hermes-eslint";
import vitest from "@vitest/eslint-plugin";

import eslintrcBase from "./.eslintrc.base.js";
import { hasBabelConflictRules } from "./scripts/babel-conflict-rules.js";
import { canUseVitestPlugin } from "./scripts/vitest-plugin.js";
import { canUseImportXPlugin } from "./scripts/import-x-plugin.js";

const require = createRequire(import.meta.url);

export default [
  {
    ignores: require("./package.json").eslintIgnore,
  },
  {
    // TODO: Figure out how to get flowtype running in flat config.
    ignores: ["test-lint/flowtype.js"],
  },
  ...(hasBabelConflictRules ? [] : [{ ignores: ["test-lint/@babel.js"] }]),
  ...(canUseImportXPlugin ? [] : [{ ignores: ["test-lint/import-x.js"] }]),
  ...(canUseVitestPlugin ? [] : [{ ignores: ["test-lint/vitest.js"] }]),
  google,
  {
    plugins: {
      "@typescript-eslint": typescriptEslint,
      "babel": fixupPluginRules(babelOld),
      // `@babel/eslint-plugin` 7 still uses removed ESLint context methods,
      // which `fixupPluginRules` patches. (The rules are kept in `index.js`
      // for users on `@babel/eslint-plugin` 7, even though v8 removed them.)
      "@babel": fixupPluginRules(babelNew),
      "@stylistic": stylistic,
      "@stylistic/js": stylisticJs,
      "@stylistic/jsx": stylisticJsx,
      "@stylistic/ts": stylisticTs,
      "flowtype": fixupPluginRules(flowtype),
      "ft-flow": fixupPluginRules(ftFlow),
      "import": importPlugin,
      ...(canUseImportXPlugin && {
        "import-x": require("eslint-plugin-import-x"),
      }),
      "standard": fixupPluginRules(standard),
      vitest,
    },
  },
  {
    rules: flowtype.configs.recommended.rules,
    settings: flowtype.configs.recommended.settings,
  },
  prettier,
  // `eslint-plugin-unicorn` >= 60 dropped the `flat/` prefixed configs.
  unicorn.configs["flat/recommended"] ?? unicorn.configs.recommended,
  ...vue.configs["flat/base"],
  ...vue.configs["flat/essential"],
  ...vue.configs["flat/strongly-recommended"],
  ...vue.configs["flat/recommended"],
  {
    languageOptions: {
      ...eslintrcBase.parserOptions,
      globals: {
        ...globals.es6,
        ...globals.node,
      },
    },
    rules: eslintrcBase.rules,
    settings: eslintrcBase.settings,
  },
  ...eslintrcBase.overrides
    .filter(
      ({ extends: extended, parser, parserOptions }) =>
        // `extends` only works with eslintrc; the flat equivalent of such an
        // override is declared below by hand (see `@html-eslint`).
        !extended && (parser || parserOptions)
    )
    .map(({ parser, parserOptions = {}, ...override }) => {
      const { ecmaVersion, sourceType, ...restParserOptions } = parserOptions;
      return {
        ...override,
        languageOptions: {
          ...(parser && { parser: require(parser) }),
          ...(ecmaVersion && { ecmaVersion }),
          ...(sourceType && { sourceType }),
          ...(Object.keys(restParserOptions).length > 0 && {
            parserOptions: restParserOptions,
          }),
        },
      };
    }),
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
    languageOptions: {
      parser: hermesEslint,
    },
    rules: {
      ...Object.fromEntries(
        Object.keys(flowtype.configs.recommended.rules).map((rule) => [
          rule,
          "off",
        ])
      ),
      "flowtype/object-type-delimiter": "off",
    },
  },
  {
    files: ["test-lint/react.js"],
    ...react.configs.flat.all,
    // `eslint-plugin-react` does not support ESLint 10 yet (it still uses
    // `context.getSourceCode()`), which `fixupPluginRules` patches.
    plugins: {
      react: fixupPluginRules(react),
    },
    rules: {
      ...react.configs.flat.all.rules,
      "react/jsx-filename-extension": "off",
      "react/jsx-no-bind": "off",
    },
  },
  {
    files: ["test-lint/vitest.js"],
    rules: { "vitest/padding-around-test-blocks": "error" },
  },
  { files: ["test-lint/@stylistic.js"], ...stylistic.configs.all },
  {
    files: ["test-lint/@stylistic__js.js"],
    ...stylisticJs.configs.all,
  },
  {
    files: ["test-lint/@stylistic__jsx.jsx"],
    ...stylisticJsx.configs.all,
  },
  {
    files: ["test-lint/@stylistic__ts.ts"],
    ...stylisticTs.configs.all,
  },
  {
    files: ["test-lint/@html-eslint.html"],
    ...html.configs["flat/recommended"],
    rules: {
      ...html.configs["flat/recommended"].rules,
      // Core rules that are meaningless for – or crash on – the HTML AST.
      "spaced-comment": "off",
      "strict": "off",
    },
  },
];
