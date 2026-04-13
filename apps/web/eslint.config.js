import js from "@eslint/js";
import eslintConfigPrettier from "eslint-config-prettier";
import tseslint from "typescript-eslint";

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    ignores: [
      ".next/**",
      "dist/**",
      "node_modules/**",
      "**/*.config.js",
      "**/*.config.mjs"
    ],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: "module",
      globals: {
        browser: true,
        node: true,
      },
    },
    rules: {
      // Reglas de seguridad (Paso 3)
      "no-eval": "error",
      "no-implied-eval": "error",
      "no-new-func": "error",
      
      // Reglas recomendadas
      "@typescript-eslint/no-explicit-any": "warn",
      "@typescript-eslint/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
      "@typescript-eslint/no-floating-promises": "off",
      "@typescript-eslint/ban-ts-comment": "off",
      "@typescript-eslint/no-empty-object-type": "off",
      "no-undef": "off", // TypeScript maneja esto
    },
  },
  eslintConfigPrettier,
];
