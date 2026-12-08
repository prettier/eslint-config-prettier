"use strict";

const { deepEqual, strictEqual } = require("assert/strict");

const { rules } = require("..");

const getRules = (postfix) =>
  Object.keys(require(`@stylistic/eslint-plugin${postfix}`).rules);

const plugins = Object.entries({
  js: "",
  ts: "@typescript-eslint/",
  jsx: "react/",
  plus: "",
}).map(([stylisticPlugin, externalPlugin]) => ({
  rules: getRules(`-${stylisticPlugin}`),
  stylisticPlugin,
  externalPlugin,
}));

// Validate that the unified plugin contains an equal number of rules as the individual plugins
strictEqual(
  ...[[getRules("")], plugins.map(({ rules }) => rules)].map(
    (group) => new Set(group.flat()).size
  )
);

// Every `@stylistic` rule that conflicts with Prettier has to be turned off in
// `index.js`. The severity of a rule is inherited from the core/plugin rule it
// wraps, except for `@stylistic/plus`, whose rules have no upstream equivalent
// and are therefore always turned off.
const unlisted = [];
for (const delimiter of ["", "/"])
  for (const { stylisticPlugin, externalPlugin, rules: pluginRules } of plugins)
    for (const rule of pluginRules) {
      const severity =
        stylisticPlugin === "plus"
          ? "off"
          : rules[
              externalPlugin +
                rule.replace(/^(func)tion(-call-spacing$)/, "$1$2")
            ];

      if (severity !== "off" && severity !== 0) {
        continue;
      }

      const ruleName = `@stylistic/${delimiter && stylisticPlugin + delimiter}${rule}`;
      if (!Object.hasOwn(rules, ruleName)) {
        unlisted.push(`${ruleName}: "off"`);
      }
    }

deepEqual(
  unlisted,
  [],
  `The following rules are missing from \`index.js\`: ${unlisted.join(", ")}`
);
