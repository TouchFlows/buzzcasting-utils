import antfu from "@antfu/eslint-config";

export default antfu({
  typescript: true,
  // `docs/` is typedoc output (regenerated, never hand-edited) and
  // `documentation/` is prose, so neither is linted as code.
  // `src/utils/emojis.ts` is kept out because its emoji regex crashes the
  // `regexp/*` plugin's unicode-set parser ("Unknown lone Unicode property name
  // or value EMod"), which aborts the whole run rather than reporting a problem.
  ignores: [
    "dist",
    "node_modules",
    "coverage",
    "docs",
    "documentation",
    "README.md",
    "CHANGELOG.md",
    "src/utils/emojis.ts",
    "scripts/check-pnpm-pin.mjs",
    "scripts/check-age-gate.mjs",
    "scripts/check-age-gate.unit.mjs",
  ],
  rules: {
    "style/no-tabs": 0,
    "style/no-mixed-spaces-and-tabs": 0,
    "no-console": 0,
    "style/arrow-parens": ["error", "always"],
    curly: ["error", "all"],
    "antfu/consistent-list-newline": "off",

    /* Whitespace and quoting are deliberately not enforced. These files are a
     * mix of tabs and 2-space indent, single and double quotes, with and without
     * semicolons; picking either convention flagged ~2,200 lines that were never
     * wrong, and the only fix was a full-tree restyle that buried every real
     * change. Lint gates correctness here - a restyle is its own change. */
    "style/indent": "off",
    "style/quotes": "off",
    "style/semi": "off",
    "style/member-delimiter-style": "off",
    "style/quote-props": "off",
    "style/operator-linebreak": "off",
    "style/comma-dangle": "off",
    "style/comma-style": "off",
    "style/object-curly-spacing": "off",
    "style/spaced-comment": "off",
    "style/space-before-function-paren": "off",
    "style/brace-style": "off",
    "antfu/if-newline": "off",
    "one-var": "off",
    "style/max-statements-per-line": "off",
    /* Import/export ordering is intentional in places (barrel files keep a
     * grouping, the README sample is didactic); sorting them is churn. */
    "perfectionist/sort-exports": "off",
    "perfectionist/sort-named-imports": "off",
    "perfectionist/sort-imports": "off",
    "perfectionist/sort-named-exports": "off",

    /* `==` is deliberate against parser state that may be a number or a string
     * (the ported HTML parser); `smart` still allows the `x == null` idiom. */
    eqeqeq: ["error", "smart"],
    /* Definition order follows the upstream parser port's layout. */
    "ts/no-use-before-define": "off",
    "prefer-rest-params": "off",

    /* `CSS` intentionally gives several members (ERROR/HIDE/KO) the same
     * colour string - the value is a style, the member name is the label. */
    "ts/no-duplicate-enum-values": "off",

    /* Top-level `const fn = () => {}` is the established shape here. */
    "antfu/top-level-function": "off",
    "antfu/reasonable-newline": "off",
    /* `@ts-ignore` is load-bearing in the ported HTML parser and in the
     * interfaces that mirror the backoffice payloads; rewriting them is a
     * separate change from keeping lint runnable. */
    "ts/ban-ts-comment": "off",
  },
  languageOptions: {
    parserOptions: {
      warnOnUnsupportedTypeScriptVersion: false,
    },
  },
}, {
  /* The tag/attribute regexes are the upstream HTML parser's; rewriting them for
   * linear-time guarantees is a behavioural change to code this package only
   * copies. Flagged here so it is a decision, not noise. */
  files: ["src/utils/htmlparser.ts"],
  rules: {
    "regexp/no-super-linear-backtracking": "off",
    "regexp/no-dupe-disjunctions": "off",
    "regexp/optimal-quantifier-concatenation": "off",
  },
});
