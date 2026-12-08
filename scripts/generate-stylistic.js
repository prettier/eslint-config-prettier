"use strict";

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

// Validate that the unified plugin contains an equal number of rules as the individual plugin
require("assert/strict").strictEqual(
  ...[[getRules("")], plugins.map(({ rules }) => rules)].map(
    (group) => new Set(group.flat()).size
  )
);

const rulesBySeverity = {};
for (const delimiter of ["", "/"])
  for (const { stylisticPlugin, externalPlugin, rules } of plugins)
    for (const rule of rules) {
      const severity =
        stylisticPlugin == "plus"
          ? "off"
          : require("..").rules[
              externalPlugin +
                rule.replace(/^(func)tion(-call-spacing$)/, "$1$2")
            ];
      (rulesBySeverity[severity] ??= {})[
        `@stylistic/${delimiter && stylisticPlugin + delimiter}${rule}`
      ] = severity;
    }

const rulesForREADME = [
  ...require("fs")
    .readFileSync(`${__dirname}/../README.md`, "utf8")
    .matchAll(/### \[(.+)]/g),
]
  .map(([, base]) =>
    Object.keys(rulesBySeverity[0]).filter((rule) => rule.endsWith(`/${base}`))
  )
  .filter(({ length }) => length);

// Every rule that conflicts with Prettier must be turned off in `index.js`.
// `rulesBySeverity` is derived from `index.js`, so this only catches the rules
// that are new in `@stylistic` (they are always `"off"`, except for the
// `@stylistic/plus` ones that have no upstream rule to inherit a severity from).
const unlisted = Object.keys({
  ...rulesBySeverity.off,
  ...rulesBySeverity[0],
}).filter((ruleName) => !Object.hasOwn(require("..").rules, ruleName));

if (module === require.main) {
  // The only output that cannot be derived from `index.js` by hand: the README
  // fragments for the special rules.
  console.log(
    rulesForREADME.map(
      (rules) =>
        `(The following applies to ${rules
          .map((rule) => `[${rule}]`)
          .join(`${rules.length == 2 ? " and" : ","} `)} as well.)`
    ),
    rulesForREADME
      .flat()
      .map((rule) => {
        const ruleWithoutPrefix = rule.replace("@stylistic/", "");
        return `[${rule}]: https://eslint.style/rules/${
          ruleWithoutPrefix.includes("/") ? "" : "default/"
        }${ruleWithoutPrefix}`;
      })
      .join("\n")
  );
}

require("assert/strict").deepEqual(
  unlisted,
  [],
  `The following rules are missing from \`index.js\`: ${unlisted
    .map((ruleName) => `${ruleName}: "off"`)
    .join(", ")}`
);
