import coreWebVitals from "eslint-config-next/core-web-vitals";
import security from "eslint-plugin-security";

const eslintConfig = [
  ...coreWebVitals,
  security.configs.recommended,
  {
    rules: {
      "max-lines": [
        "warn",
        { max: 200, skipBlankLines: true, skipComments: true },
      ],
      "max-len": [
        "warn",
        {
          code: 120,
          ignoreUrls: true,
          ignoreStrings: true,
          ignoreTemplateLiterals: true,
          ignoreRegExpLiterals: true,
          ignoreComments: true,
        },
      ],
      // Console output control
      "no-console": ["warn", { allow: ["warn", "error"] }],
      // Security rules
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      "no-script-url": "error",
      // Downgrade security plugin rules that are too noisy for this codebase
      "security/detect-object-injection": "off",
      "security/detect-non-literal-regexp": "warn",
      // Downgrade React compiler rules to warnings (too strict for existing patterns)
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/static-components": "warn",
      "react-hooks/refs": "warn",
    },
  },
  // Relax rules for auto-generated shadcn UI components and type definitions
  {
    files: ["src/components/ui/**", "src/shared/types/**", "src/__tests__/**"],
    rules: {
      "max-len": "off",
      "max-lines": "off",
    },
  },
];

export default eslintConfig;
