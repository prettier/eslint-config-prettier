"use strict";

/**
 * @import { ESLint } from 'eslint
 */

const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");
const config = require("../");
const { hasBabelConflictRules } = require("../scripts/babel-conflict-rules");
const { canUseImportXPlugin } = require("../scripts/import-x-plugin");

const ROOT = path.join(__dirname, "..");
const TEST_CONFIG_DIR = path.join(ROOT, "test-config");

// Some plugins expose their rules under more than one namespace. Map them to
// the package name, which is what the README documents.
const PLUGIN_ALIASES = {
  "@vitest": "@vitest/eslint-plugin",
  "html": "@html-eslint",
  "vitest": "@vitest/eslint-plugin",
};

const plugins = [
  ...new Set(
    Object.keys(config.rules).map((ruleName) => {
      const parts = ruleName.split("/");
      return parts.length > 1 ? (PLUGIN_ALIASES[parts[0]] ?? parts[0]) : "core";
    })
  ),
];

// The rules of the following plugins are unknown to the installed versions:
// the parenthesized ones are ESM only without eslintrc support now, `html` is
// another namespace of `@html-eslint` that eslintrc cannot resolve, and
// `@babel/eslint-plugin` 8 removed the `@babel/*` rules that `index.js` keeps
// for users on v7.
const unknownRulePrefixes = [
  "@stylistic",
  "@typescript-eslint",
  "@vitest",
  "html",
  "unicorn",
  "vitest",
];
if (!hasBabelConflictRules) unknownRulePrefixes.push("@babel");
const unknownRuleAllowlist = new RegExp(`^(${unknownRulePrefixes.join("|")})/`);

beforeAll(() => {
  createTestConfigDir();
});

function createTestConfigDir() {
  fs.rmSync(TEST_CONFIG_DIR, { recursive: true, force: true });
  fs.mkdirSync(TEST_CONFIG_DIR);

  // Change all rules to "warn", so that ESLint warns about unknown rules.
  // Note: With flat config, ESLint throws errors for _removed_ rules if
  // set to anything other than "off".
  const newRules = Object.fromEntries(
    Object.keys(config.rules)
      .filter((name) => canUseImportXPlugin || !name.startsWith("import-x/"))
      .map((ruleName) => [ruleName, "warn"])
  );

  const newConfig = { ...config, rules: newRules };

  fs.writeFileSync(
    path.join(TEST_CONFIG_DIR, "index.js"),
    `module.exports = ${JSON.stringify(newConfig, null, 2)};`
  );

  const filesToCopy = [
    "prettier.js",
    ".eslintrc.js",
    ".eslintrc.base.js",
    "eslint.config.mjs",
    "eslint.base.config.mjs",
  ];

  for (const fileToCopy of filesToCopy) {
    fs.copyFileSync(
      path.join(ROOT, fileToCopy),
      path.join(TEST_CONFIG_DIR, fileToCopy)
    );
  }
}

// `@babel/eslint-plugin` 8 removed the rules that `index.js` still lists for
// users on v7, so there is no `@babel` rule left to test.
const testablePlugins = plugins.filter(
  (plugin) => plugin !== "@babel" || hasBabelConflictRules
);

// The plugins whose `test-lint/` file is not `<plugin>.js`.
const TEST_LINT_FILES = {
  "@html-eslint": "@html-eslint.html",
  "@typescript-eslint": "@typescript-eslint.ts",
  "@vitest/eslint-plugin": "vitest.js",
  "vue": "vue-file.vue",
};

describe("all plugins have tests in test-lint/", () => {
  for (const plugin of testablePlugins) {
    test(plugin, () => {
      const testFileName = TEST_LINT_FILES[plugin] ?? `${plugin}.js`;
      expect(fs.existsSync(path.join(ROOT, "test-lint", testFileName))).toBe(
        true
      );
    });
  }
});

describe("all plugins are mentioned in the README", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const readmePlugins = plugins.filter((plugin) => plugin !== "core");
  for (const plugin of readmePlugins) {
    test(plugin, () => {
      expect(readme).toMatch(
        plugin.startsWith("@") ? plugin : `eslint-plugin-${plugin}`
      );
    });
  }
});

describe("all special rules are mentioned in the README", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const specialRuleNames = Object.keys(config.rules).filter(
    (name) => config.rules[name] === 0
  );

  for (const name of specialRuleNames) {
    test(name, () => {
      expect(readme).toMatch(name);
    });
  }
});

describe('all rules are set to "off" or 0', () => {
  for (const [name, value] of Object.entries(config.rules)) {
    test(name, () => {
      expect(value === "off" || value === 0).toBe(true);
    });
  }
});

test("there are no unknown rules", () => {
  const useEslintrc = process.env.ESLINT_USE_FLAT_CONFIG === "false";
  const result = childProcess.spawnSync(
    "yarn",
    [useEslintrc ? "test:lint-rules" : "test:lint-rules:flat"],
    { encoding: "utf8", shell: true }
  );

  // Some packages (such as the deprecated `@stylistic/eslint-plugin-js`)
  // print deprecation warnings to stdout, which pollutes the JSON report.
  // ESLint always prints the report last, so only parse from there.
  const json = result.stdout.slice(result.stdout.lastIndexOf("\n[") + 1);

  if (json) {
    /**
     * @type {ESLint.LintResult[]}
     */
    const output = JSON.parse(json);
    const { messages } = output[0];
    for (const { message } of messages) {
      const matched = /rule\s+'([^']+)'.*not found/.exec(message);
      const ruleName = matched?.[1];
      expect(
        ruleName == null || !useEslintrc || unknownRuleAllowlist.test(ruleName)
      ).toBe(true);
    }
  } else {
    expect(result.stderr).not.toMatch(/rule\s+'[^']+'.*not found/);
  }
});

// `eslint-find-rules` does not support ESLint 10, which removed the
// `useEslintrc` option. The CI jobs that downgrade ESLint to 8/9 (and pin
// `eslint-find-rules@4` where needed) keep covering this.
const testDeprecatedRules =
  Number(require("eslint/package.json").version.split(".", 1)[0]) < 10
    ? test
    : test.skip;

testDeprecatedRules("support omitting all deprecated rules", () => {
  const run = (env = {}, ...args) =>
    childProcess.spawnSync("yarn", ["test:deprecated", ...args], {
      encoding: "utf8",
      shell: true,
      env: {
        ...process.env,
        ...env,
      },
    });

  const result1 = run({
    ESLINT_CONFIG_PRETTIER_NO_DEPRECATED: undefined,
  });
  const result2 = run({
    ESLINT_CONFIG_PRETTIER_NO_DEPRECATED: "true",
  });

  expect(result1.status).toBe(1);
  expect(result1.stdout).toContain("deprecated rules");
  expect(result2.status).toBe(0);

  const result3 = run(
    {
      ESLINT_CONFIG_PRETTIER_NO_DEPRECATED: undefined,
    },
    "--flatConfig"
  );
  const result4 = run(
    {
      ESLINT_CONFIG_PRETTIER_NO_DEPRECATED: "true",
    },
    "--flatConfig"
  );

  expect(result3.status).toBe(1);
  expect(result3.stdout).toContain("deprecated rules");
  expect(result4.status).toBe(0);
});
