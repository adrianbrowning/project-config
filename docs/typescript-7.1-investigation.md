# TypeScript 7.1 compatibility

## Repository commands

Run `pnpm lint:esl:native` for the opt-in TypeScript 7.1 ESLint check.
It layers the native project service over the standard config only for
`.ts` and `.tsx`. It disables `sonarjs/deprecation` and
`sonarjs/function-return-type` for those files because both crashed through
the native compiler facade on current main. The TypeScript ESLint
`no-deprecated` rule continues to check TypeScript code.

The measured preset and consumer results below include the earlier v0.0.38
investigation. The repository command also covers the workspace tooling
added since that version.

## Compiler compatibility
TypeScript 7.1.2 works as a standalone compiler for this workspace and all
12 published TSConfig presets. Keep TypeScript 6 as the `typescript` dependency
for typed ESLint and the Rollup watch command. The branch installs 7.1.2 as a
development-only alias so both compilers can check the same source tree.

```sh
pnpm install --frozen-lockfile
pnpm lint:ts    # TypeScript 6.0.3
pnpm lint:ts:7  # TypeScript 7.1.2
```

Both packages expose a `tsc` executable, so each script calls its compiler
explicitly. The TypeScript 7 check disables incremental mode to avoid sharing
the TypeScript 6 build-info file. The repository config explicitly loads
`@types/node` because TypeScript 7 reported missing Node globals and built-in
modules without it. The published TypeScript peer range remains `^6.0.3`.

## Direct dependency replacement

- With `typescript@7.1.2` in place of `typescript@6.0.3`, pnpm reported unmet
  typescript-eslint peers. ESLint failed to load the config when `ts-api-utils`
  tried to read `ts.TypeFlags.Intrinsic`. Both the locked typescript-eslint
  version (8.64.0) and the latest checked release (8.77.0) declare
  `typescript: >=4.8.4 <6.1.0`. The newer parser's experimental `tsgo` backend
  also requires TypeScript 6. With that backend enabled in a scratch checkout,
  linting `src/ts-tasks.ts` reached `sonarjs/deprecation` and then failed because
  the native checker facade lacks `getSuggestionDiagnostics`. [Parser documentation](https://typescript-eslint.io/packages/parser/#experimental-native-backends)
- `@rollup/plugin-typescript` 12.3.0 and 12.4.0 both failed to load because they
  read `ModuleKind.ES2015` from the classic compiler API. The plugin loaded
  with TypeScript 6 installed alongside the 7.1 alias. The package's esbuild
  build and pack completed with the side-by-side setup.

## Preset checks

Temporary ESM consumer projects extended each preset by its published package
export from the packed tarball. All 12 presets passed under both TypeScript
6.0.3 and 7.1.2. The six `tsc` presets emitted JavaScript with rewritten local
import extensions. The library presets in that group emitted declarations,
and the monorepo variants emitted declaration maps. The six bundler presets
passed `--noEmit`.

The packed CLI also configured a Node library with 7.1.2 already installed.
The generated project passed its type check. Both workspace compiler checks,
the ESLint check, and all 15 unit tests passed. The Vitest integration runs
were stopped before completion because repeated dependency-tree copies were
slow on the Termux host.

Microsoft documents the side-by-side approach and the new 7.1 compiler API.
[TypeScript 7.0 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/#running-side-by-side-with-typescript-6-0) · [TypeScript 7.1 release notes](https://devblogs.microsoft.com/typescript/announcing-typescript-7-1/)

## Support options

| Consumer goal | Path | Evidence |
| --- | --- | --- |
| Use 7.1 for builds and type checks with the existing ESLint presets | Keep `typescript@^6.0.3` for the lint stack and install 7.1.2 under a neutral compiler alias | Packed consumers with `typescript7` passed strict pnpm and npm installation, 7.1.2 type checking, and ESLint. Both ESLint presets ran under pnpm, and a negative control triggered the typed `no-floating-promises` rule. |
| Install only TypeScript 7.1 and consume the TSConfig presets | Publish the config files as a standalone preset package | A prototype tarball installed with npm's strict peer checks and type-checked a Node library. `npm ls typescript` listed only 7.1.2. |
| Install only TypeScript 7.1 and run the existing typed ESLint preset | Wait for the lint stack to support the native compiler API, including the TypeScript integrations in its plugins | The experimental parser still needs TypeScript 6. SonarJS 4.2.3 still crashes in `sonarjs/deprecation` with the native backend. |

### Side-by-side compiler support

Use a compiler-only alias. The parser reserves `@typescript/native` for its
experimental backend, and pnpm 10.34.5 rejected that alias with 7.1.2 when
typescript-eslint 8.77.0 was resolved under strict peer checks. Microsoft's
`@typescript/typescript6` shim also reports package version 6.0.2, below this
package's `^6.0.3` peer minimum, even though it loads the TypeScript 6 API from
its own dependency.

```sh
pnpm add -D typescript@^6.0.3 typescript7@npm:typescript@7.1.2
```

Use `node ./node_modules/typescript7/bin/tsc --noEmit` as the `lint:ts` script in
projects that opt in. Both compiler packages expose a `tsc` bin, so selecting
the alias explicitly gives deterministic results. ESLint continues to use
TypeScript 6 to read the consumer's project, which means lint and compiler
diagnostics can differ and shared TSConfigs must stay usable by both versions.
For the Termux lint checks, the consumer fixture used the repository's locked
`unrs-resolver` 1.11.1. The fresh resolver 1.13.0 selected by the consumer's
dependency ranges failed to load its Android ARM64 binding.

To support this in the setup CLI, give the TypeScript tasks an opt-in compiler
choice and use it in both interactive and non-interactive script generation.
Rerunning the current packed CLI replaced the explicit alias command with
`tsc --noEmit`, so an opt-in needs to survive subsequent setup runs.
Keep `lint:ts` as the script name so the generated GitHub Actions
workflow calls the selected compiler. Keep the CLI's install default and
minimum-version check independent of the published peer range, which both build
paths currently inject into the setup bundle.

### Direct installation and the build

Changing the packed manifest's peer range to `^6.0.3 || ^7.1.2` still failed
strict pnpm installation. Moving TypeScript 6 from the peer range to a private
dependency also failed strict pnpm and npm installation, since lint plugins
still resolved their own TypeScript peers against the consumer's 7.1.2.

The release build already uses esbuild and can support the compiler alias
without a bundler change. For a future removal of classic TypeScript from the
development build, share that esbuild configuration with watch mode and run
type-checking as its own command. The current Rollup watch command still
depends on the classic API and a scratch run with TypeScript 6 also failed to
resolve its `src/setup.js` entry. A shared esbuild watch mode would need to
preserve the CLI entry point, workflow embedding, and ESLint config outputs.
[esbuild watch API](https://esbuild.github.io/api/#watch) · [Rollup TypeScript 7 support issue](https://github.com/rollup/plugins/issues/2016)

## Native typed ESLint pilot

The pilot used typescript-eslint 8.77.0, classic TypeScript 6.0.3, and native
TypeScript 7.1.2 via `@typescript/native`. The override went last in the flat
config for both the main and styled entry points. It limits the experiment to
the `.ts` and `.tsx` files already covered by the TypeScript rules.

The investigation branch already installs the two compilers. In a scratch
checkout, update `typescript-eslint` and `@typescript-eslint/utils` to 8.77.0,
merge the pnpm settings below, and extend either existing ESLint config with
this override.

```js
export default [
  ...config,
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: { EXPERIMENTAL_backend: "tsgo" },
      },
    },
    rules: { "sonarjs/deprecation": "off" },
  },
];
```

`@typescript-eslint/no-deprecated` is already enabled by the main preset.
With the override, it reported calls to a deprecated function imported from
another file in both TS and TSX. The pilot drops SonarJS's separate messages
on the import and call. Both backends also reported the seeded violations for
floating and misused promises, awaiting a non-thenable, unnecessary conditions
and assertions, and missing `async`. The styled config still reported an
import that should be type-only.

pnpm 10.34.5 rejected the parser's optional `@typescript/native` alias peer in
a fresh strict install. Allowing the tested version for that specific peer
passed strict resolution. The upgraded workspace also resolved SonarJS's own
TypeScript dependency to 5.9.3 in the first run. This produced 26 SonarJS
findings with either parser backend, whereas the current branch reported none.
Pinning SonarJS to the branch's existing compiler version restored a clean
result across all 37 repository files with both backends. The five fixture
files produced identical diagnostics except for the four SonarJS deprecation
messages that the override removed. The styled fixture run showed the same
difference. Config inspection confirmed that the override selects `tsgo` for
TS and TSX and keeps the original parser settings and SonarJS deprecation rule
for JavaScript.

```yaml
overrides:
  "eslint-plugin-sonarjs>typescript": "6.0.3"
peerDependencyRules:
  allowedVersions:
    "@typescript-eslint/typescript-estree>@typescript/native": "7.1.2"
```

A separate consumer installed the packed config under strict pnpm peer checks
using the same settings and the Termux resolver pin above. Both published
ESLint presets passed on a clean source file with the override, and the main
preset reported seeded deprecated use and a floating promise. This consumer
resolved SonarJS 4.2.3. The pilot settings were applied in scratch workspaces.

[typescript-eslint native backend documentation](https://typescript-eslint.io/packages/parser/#experimental-native-backends) · [typescript-eslint 8.73.0 release](https://github.com/typescript-eslint/typescript-eslint/releases/tag/v8.73.0) · [pnpm peer version rules](https://pnpm.io/settings#peerdependencyrulesallowedversions)
