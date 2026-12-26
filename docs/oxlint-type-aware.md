# Oxlint type-aware pilot

Run `pnpm lint:oxlint` to check the repository's TypeScript-aware rules using
Oxlint and its native Go backend. The pilot runs independently of the existing
ESLint scripts. A Linux GitHub Actions job checks changes to the pilot config
and supports manual runs.

The config enables the existing preset's seven TypeScript-aware rules:
`await-thenable`, `no-deprecated`, `no-floating-promises`,
`no-misused-promises`, `no-unnecessary-condition`,
`no-unnecessary-type-assertion`, and `promise-function-async`. Deprecation
remains a warning. ESLint continues to run the SonarJS, React, stylistic, and
other plugin rules in the existing preset.

Node and pnpm install the pinned Oxlint and tsgolint packages on supported Linux
hosts. For the Termux ARM64 smoke test, the packaged Linux ARM64 tsgolint
executable ran directly and was selected with `OXLINT_TSGOLINT_PATH`. The npm
backend's platform selection currently has no Android target.

A broader migration needs a diagnostic comparison for the remaining ESLint
plugins before removing classic TypeScript from the toolchain.
[Oxlint type-aware linting](https://oxc.rs/docs/guide/usage/linter/type-aware)
