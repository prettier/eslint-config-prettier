"use strict";

/**
 * @import { ESLint } from 'eslint
 */

const childProcess = require("child_process");
const fs = require("fs");
const path = require("path");
const config = require("../");
const { hasBabelConflictRules } = require("../scripts/babel-conflict-rules");

const ROOT = path.join(__dirname, "..");
const TEST_CONFIG_DIR = path.join(ROOT, "test-config");

const plugins = [
  ...new Set(
    Object.keys(config.rules).map((ruleName) => {
      const parts = ruleName.split("/");
      return parts.length > 1 ? parts[0] : "core";
    })
  ),
];

// The rules of the following plugins are unknown to the installed versions.
// The parenthesized plugins are ESM only without eslintrc support now, and
// `@babel/eslint-plugin` 8 removed the `@babel/*` rules that `index.js` keeps
// for users on v7.
const unknownRuleAllowlist = hasBabelConflictRules
  ? /^(@stylistic|@typescript-eslint|unicorn)\//
  : /^(@babel|@stylistic|@typescript-eslint|unicorn)\//;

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
    Object.keys(config.rules).map((ruleName) => [ruleName, "warn"])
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

describe("all plugins have tests in test-lint/", () => {
  testablePlugins.forEach((plugin) => {
    test(plugin, () => {
      const testFileName =
        plugin === "vue"
          ? "vue-file.vue"
          : plugin === "@typescript-eslint"
            ? `${plugin}.ts`
            : `${plugin}.js`;
      expect(fs.existsSync(path.join(ROOT, "test-lint", testFileName))).toBe(
        true
      );
    });
  });
});

describe("all plugins are mentioned in the README", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  plugins
    .filter((plugin) => plugin !== "core")
    .forEach((plugin) => {
      test(plugin, () => {
        expect(readme).toMatch(
          plugin.startsWith("@") ? plugin : `eslint-plugin-${plugin}`
        );
      });
    });
});

describe("all special rules are mentioned in the README", () => {
  const readme = fs.readFileSync(path.join(ROOT, "README.md"), "utf8");
  const specialRuleNames = Object.keys(config.rules).filter(
    (name) => config.rules[name] === 0
  );

  specialRuleNames.forEach((name) => {
    test(name, () => {
      expect(readme).toMatch(name);
    });
  });
});

describe('all rules are set to "off" or 0', () => {
  Object.entries(config.rules).forEach(([name, value]) => {
    test(name, () => {
      expect(value === "off" || value === 0).toBe(true);
    });
  });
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
    output[0].messages.forEach(({ message }) => {
      const matched = /rule\s+'([^']+)'.*not found/.exec(message);
      const ruleName = matched?.[1];
      expect(
        ruleName == null ||
          !useEslintrc ||
          // The following are ESM only without eslintrc supported now, and
          // `@babel/eslint-plugin` 8 removed the `@babel/*` rules that
          // `index.js` keeps for users on v7.
          (hasBabelConflictRules
            ? /^(@stylistic|@typescript-eslint|unicorn)\//
            : /^(@babel|@stylistic|@typescript-eslint|unicorn)\//
          ).exec(ruleName) != null
      ).toBe(true);
    });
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

  expect(result1.status).not.toBe(0);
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

  expect(result3.status).not.toBe(0);
  expect(result4.status).toBe(0);
});
