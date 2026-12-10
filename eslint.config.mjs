import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";

export default defineConfig([
  ...nextVitals,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts"]),
  {
    files: [
      "components/QrCodeGenerator.tsx",
      "components/redux-learning/TaxonSearch.js",
      "components/saga-learning/SagaProvider.js",
      "pages/_app.js",
      "pages/index.js",
      "pages/logicQuestions.js",
      "pages/puzzleGame.js",
    ],
    rules: { "react-hooks/set-state-in-effect": "warn" },
  },
  {
    files: ["components/saga-learning/SagaProvider.js", "pages/_app.js"],
    rules: { "react-hooks/refs": "warn" },
  },
  {
    files: ["pages/cardGame.js"],
    rules: { "react-hooks/immutability": "warn" },
  },
  {
    files: ["pages/puzzleGame.js"],
    rules: { "react-hooks/static-components": "warn" },
  },
]);
