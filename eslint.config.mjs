import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Enforce Foundations primitives and React 19 form types outside foundations/.
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/foundations/**"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "next/link",
              message:
                "Use Foundations link primitives (RowLink, TextLink, ButtonLink, NavLink, BrandLink) instead of raw next/link.",
            },
            {
              name: "react",
              importNames: ["FormEvent"],
              message:
                "FormEvent is deprecated in React 19. Use SubmitEvent<HTMLFormElement> instead.",
            },
          ],
        },
      ],
      "no-restricted-syntax": [
        "error",
        {
          selector: "JSXOpeningElement[name.name='a']",
          message:
            "Use Foundations FileLink, TextLink, or RowLink instead of a raw <a> outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name=/^(h[1-6]|p)$/]",
          message:
            "Use Foundations typography (Headline, SectionTitle, Copy, Caption) instead of raw text elements outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name='button']",
          message:
            "Use Foundations Button instead of a raw <button> outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name='table']",
          message:
            "Use Foundations DataTable instead of a raw <table> outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name='select']",
          message:
            "Use Foundations Select instead of a raw <select> outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name='input']",
          message:
            "Use Foundations Input, Checkbox, or FilePicker instead of a raw <input> outside src/components/foundations/.",
        },
        {
          selector: "JSXOpeningElement[name.name='textarea']",
          message:
            "Use Foundations Textarea instead of a raw <textarea> outside src/components/foundations/.",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
