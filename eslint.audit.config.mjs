import { config } from "@remotion/eslint-config-flat";
import sonarjs from "eslint-plugin-sonarjs";

/** Broad, type-aware review scan; intentionally separate from the render lint gate. */
export default [
  {
    ignores: [
      "node_modules/**",
      "outputs/**",
      "build/**",
      "out/**",
      "public/**",
    ],
  },
  {
    files: ["**/*.{ts,tsx,js,mjs,cjs}"],
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        fetch: "readonly",
        console: "readonly",
        process: "readonly",
        URL: "readonly",
        Buffer: "readonly",
      },
      parser: config.find((item) => item.languageOptions?.parser)
        .languageOptions.parser,
      parserOptions: {
        project: "./tsconfig.audit.json",
        ecmaFeatures: { jsx: true },
      },
    },
    plugins: { sonarjs },
    rules: Object.fromEntries(
      Object.keys(sonarjs.rules).map((name) => [`sonarjs/${name}`, "error"]),
    ),
  },
];
