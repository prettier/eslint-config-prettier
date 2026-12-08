"use strict";

const { deepEqual, strictEqual } = require("assert/strict");
const { readFileSync } = require("fs");

const config = require("..");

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
const rulesBySeverity = {};
for (const delimiter of ["", "/"])
  for (const { stylisticPlugin, externalPlugin, rules } of plugins)
    for (const rule of rules) {
      const severity =
        stylisticPlugin === "plus"
          ? "off"
          : config.rules[
              externalPlugin +
                rule.replace(/^(func)tion(-call-spacing$)/, "$1$2")
            ];
      (rulesBySeverity[severity] ??= {})[
        `@stylistic/${delimiter && stylisticPlugin + delimiter}${rule}`
      ] = severity;
    }

const unlisted = Object.entries({
  ...rulesBySeverity.off,
  ...rulesBySeverity[0],
})
  .filter(([ruleName]) => !Object.hasOwn(config.rules, ruleName))
  .map(([ruleName, severity]) => `${ruleName}: ${JSON.stringify(severity)}`);

deepEqual(
  unlisted,
  [],
  `The following rules are missing from \`index.js\`: ${unlisted.join(", ")}`
);

// The special rules need a link definition and a caveat in the README.
const readme = readFileSync(`${__dirname}/../README.md`, "utf8");
const readmeCaveats = readme
  .split("\n")
  .filter((line) => line.startsWith("(The following applies to"));

const missingFromReadme = [];
const specialRules = Object.keys(rulesBySeverity[0]);
for (const ruleName of specialRules) {
  const ruleWithoutPrefix = ruleName.replace("@stylistic/", "");
  const link = `[${ruleName}]: https://eslint.style/rules/${
    ruleWithoutPrefix.includes("/") ? "" : "default/"
  }${ruleWithoutPrefix}`;

  if (!readme.includes(link)) {
    missingFromReadme.push(link);
  }

  if (readmeCaveats.every((line) => !line.includes(`[${ruleName}]`))) {
    missingFromReadme.push(`“The following applies to … [${ruleName}] …”`);
  }
}

deepEqual(
  missingFromReadme,
  [],
  `The following are missing from \`README.md\`: ${missingFromReadme.join(", ")}`
);
