import config from "./eslint.config.ts";

export default [
  ...config,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: { EXPERIMENTAL_backend: "tsgo" },
      },
    },
    rules: {
      "sonarjs/deprecation": "off",
      "sonarjs/function-return-type": "off",
    },
  },
];
