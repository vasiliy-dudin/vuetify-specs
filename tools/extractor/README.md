# vuetify-tokens-extractor

Extracts Vuetify component styles (padding, radius, fonts, colours, sizes, states) into JSON — one file per component. The data source is compiled CSS, so custom SASS variables and blueprints are picked up automatically.

## Where it lives

The tool is part of `vuetify-specs`. It was a standalone package, `github:vasiliy-dudin/vuetify-tokens-extractor`, until 2026-12-26; that repository holds its earlier history. Its dependencies `postcss` and `jiti` are in the `package.json` of `vuetify-specs`.

The tool resolves `vuetify` from the current folder with Node module resolution, the same way `import 'vuetify'` would. It never brings its own copy.

## Quick start

From the root of `vuetify-specs`:

```bash
pnpm extract                                              # all components
node tools/extractor/extract-style-tokens.mjs VBtn VChip --out generated/style-tokens  # only these
```

The theme comes from `vuetify-tokens.config.ts` in the current folder, found automatically. The tool prints which source it took:

```bash
theme source auto-detected: vuetify-tokens.config.ts
```

Pass `--vuetify-options` to name a theme source yourself, whether that is an app's own `createVuetify()` file or a config of your own:

```bash
node tools/extractor/extract-style-tokens.mjs --all --vuetify-options path/to/plugins/vuetify.ts
```

Output is written to `style-tokens/` in the current folder unless `--out` names another; `pnpm extract` uses `generated/style-tokens/`. It holds one JSON per component, plus `_theme.json` with theme colours and variables.

## Output format

The default format is compact: flat keys such as `variant:elevated`, `size:default`, `state:hover element:overlay`, containing only design-relevant CSS properties.

Styles of nested layers have their own keys: `child:v-overlay__content/v-card` is the path from the component to the layer, `pseudo:after` a pseudo-element, `has:.v-icon` a `:has()` condition.

```json
"variant:elevated": {
  "background": { "value": "rgb(255,251,254)", "var": "rgb(var(--v-theme-surface))" }
},
"size:default": { "height": "36px", "padding": "0 16px" }
```

`value` is the resolved value for the default theme; `var` is the original CSS variable (a candidate Figma Variable).

Extra fields in each file:
- `figmaVariableCandidates` — theme variables the component uses
- `usedInContexts` — other components that override this one's styles
- `propDefaults` — resolved prop defaults (global + component-specific, including blueprint defaults)

`--full` returns the detailed format: each CSS rule as its own entry with its selector and conditions (`base`/`variants`/`sizes`/`states`/`elements`/...). Use it to debug the tool itself or when every detail is needed without loss.

## Options

| Flag | Purpose |
|---|---|
| `--all` | all components instead of an explicit list |
| `--css <path>` | custom CSS instead of `<vuetify>/dist/vuetify.css` (repeatable) |
| `--out <dir>` | output folder (defaults to `style-tokens/` in the cwd) |
| `--vuetify-root <path>` | use this vuetify install instead of resolving one from the cwd |
| `--blueprint md1\|md2\|md3` | apply a blueprint when generating the theme |
| `--vuetify-options <file>` | theme source: your app's own `createVuetify()` file, or a plain data module default-exporting `createVuetify` options. Overrides auto-detection. TypeScript is loaded via jiti |
| `--theme-css <file>` | pre-built theme CSS instead of generating it in Node |
| `--no-theme` | skip theming: `var` values stay unresolved, `propDefaults: null` |
| `--full` | detailed format instead of compact |

When no theme source is given and none is auto-detected, theme values come from Vuetify's own defaults (no blueprint, default light/dark themes). The tool then prints a warning to stderr and records `$meta.themeWarning` in every file it writes, because those values do not reflect your project's own `createVuetify()` config.

## Where the theme data comes from

Theme colours and interaction-state opacities (`--v-theme-*`, `--v-hover-opacity`, ...) aren't in the compiled CSS — Vuetify generates them at runtime from `createVuetify()` options. This tool reproduces that headlessly in Node, with no browser and no dev server.

### Two shapes of theme source

`--vuetify-options` accepts either, and the tool tells them apart by what the module exports:

**Your app's own Vuetify file** — the one that calls `createVuetify()`. Nothing to keep in sync, because it *is* the app's configuration. The tool imports it with stylesheet imports replaced by empty modules and extensionless relative imports resolved, calls its exported install function with a stand-in Vue app, and takes the Vuetify instance that function installs.

```ts
// packages/docs/src/plugins/vuetify.ts — untouched application code
export function installVuetify (app: App) {
  const vuetify = createVuetify({ blueprint: md3, theme: { themes: { light: { colors: { primary: '#3545E1' } } } } })
  app.use(vuetify)
}
```

**A plain data module** default-exporting `createVuetify` options. Use it when the app file can't be loaded, or when the extracted theme should deliberately differ from the app's:

```ts
// vuetify-tokens.config.ts
export default {
  blueprint: 'md3',
  theme: { themes: { light: { colors: { primary: '#3545E1' } } } },
}
```

`blueprint` is a plain string here (`md1` / `md2` / `md3`) — the tool resolves it from the same Vuetify install the CSS came from, so the config needs no `vuetify/blueprints` import.

### What gets detected when you pass nothing

With no `--vuetify-options`, `--blueprint`, `--theme-css` or `--no-theme`, the first of these that exists in the cwd is used, and the choice is printed to stderr:

1. `vuetify-tokens.config.ts` / `.mts` / `.mjs` / `.js`
2. `packages/docs/src/plugins/vuetify.ts`
3. `src/plugins/vuetify.ts`

A dedicated config file therefore overrides the app file without touching application code. If none exists, the theme falls back to Vuetify's built-in defaults and the tool says so.

### Requirements and limits for app files

- Loading an app file needs **Node 22.15 or newer** (it uses `node:module` `registerHooks` to stub stylesheets). Plain data modules have no such floor. The error message says which case you hit.
- The app file is **executed**, so it must be free of side effects beyond building Vuetify. Auto-imported globals (`h`, `camelize`) are fine as long as they are only used inside functions, not at module top level.
- The module must either export exactly one function that installs Vuetify onto the app it is given, or export the created instance directly.
- Theme changes made at runtime, after `createVuetify()`, are invisible here — see the limitations note in `CLAUDE.md`.

### Other ways in

- `--blueprint <name>` — Vuetify defaults plus a blueprint, ignoring any project config.
- `--theme-css <file>` — a stylesheet you already captured (e.g. the contents of a running app's `<style id="vuetify-theme-stylesheet">` tag), which skips Node generation entirely.
- `--no-theme` — no theme at all: `var()` references stay unresolved.

## Using another Vuetify install

To read a Vuetify other than the one in `vuetify-specs`, for example the one an app has installed, point at it and write to another folder:

```bash
node tools/extractor/extract-style-tokens.mjs VBtn --vuetify-root path/to/app/node_modules/vuetify --out other-tokens
```

## How it works

1. `vuetify-root.mjs` — resolves the `vuetify` package location from the given `cwd` (or `--vuetify-root`).
2. `components.mjs` — the component list and their CSS classes come from `<vuetify>/dist/json/importMap.json`.
3. `parser.mjs` — CSS is parsed with postcss; rules are sorted into variants/sizes/states based on exact class-token matching (`v-btn` is never confused with `v-btn-group`).
4. `app-loader.mjs` — makes app source importable in Node (stylesheet imports stubbed, extensionless imports resolved) and pulls the Vuetify instance out of it.
5. `theme.mjs` — the theme and prop defaults come from that instance, or from calling `createVuetify(...)` on a plain options module. No browser required.
6. `condense.mjs` / `serialize.mjs` — assembles the final JSON (compact or full), substituting theme values.
