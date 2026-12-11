import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,

  {files:['app/page.tsx','app/en/page.tsx'],rules:{'@next/next/no-sync-scripts':'off'}}, // Original type=module avatar scripts.
  {files:['app/communications.ts','app/tic-service.ts','app/quote-workbook.ts','app/gestion/visit-audio.tsx'],rules:{'@typescript-eslint/no-explicit-any':'off'}}, // Legacy dynamic workbook / browser speech interfaces.
  {files:['app/gestion/visit-audio.tsx'],rules:{'react-hooks/refs':'off','react-hooks/set-state-in-effect':'off'}},
  {files:['app/gestion/console.tsx','app/gestion/communications-panel.tsx'],rules:{'react-hooks/set-state-in-effect':'off'}}, // Existing imperative data-loading panels.

  globalIgnores([
    "dist/**",
    ".vinext/**",
    ".wrangler/**",
    ".sites-runtime/**",
    "outputs/**",
    "work/**",
  ]),
  {
    files: ["components/ui/**/*.{ts,tsx}", "hooks/use-mobile.ts"],
    rules: {
      // These files are vendored verbatim from shadcn@4.17.0. Keep the
      // registry source intact while applying the stricter rules to Site code.
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
