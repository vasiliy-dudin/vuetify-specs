# vuetify-specs

Vuetify component styles for the Lenta OSA Figma kit, taken from the npm package `vuetify` with the `md3` blueprint and the admin theme from the design tokens. No Vuetify source checkout is needed.

The theme is read from `..\lenta-cs-design-tokens\dist\vuetify-theme.js`, so that repository must sit next to this one.

## Structure

| Path | Role | Edit by hand |
|---|---|---|
| `vuetify-tokens.config.ts` | Theme source for the extractor, found automatically in the project root: blueprint `md3` plus both themes imported from the design tokens | Yes |
| `tools/extractor/` | The tool that turns compiled Vuetify CSS into JSON. `README.md` there lists its options, `CLAUDE.md` explains the parser | Yes, when the tool needs a fix |
| `tools/reference/` | Renders real Vuetify components and compares them with Figma. See its `README.md` | Yes |
| `generated/reference/` | Output of `tools/reference`. Not committed | No |
| `generated/style-tokens/` | Output: one JSON per component plus `_theme.json`. `pnpm extract` deletes and rebuilds it. Not committed | No |
| `docs/figma-vuetify-mapping/` | Notes on mapping the Figma kit to Vuetify. No script reads them | Yes |

## Regenerate

```powershell
pnpm install
pnpm extract
```

Run it after the design tokens were rebuilt (`npm run build` in `lenta-cs-design-tokens`) or the Vuetify version changed. Check in `generated\style-tokens\_theme.json` that `vuetifyVersion` is the expected version and that light `primary` equals `primary` in the tokens' `dist\vuetify-theme.js`.

`generated` is not committed (see `.gitignore`). After cloning, run `pnpm install` and `pnpm extract` to get it.

To extract only some components, pass `--out` too; without it the tool writes to `style-tokens` in the project root:

```powershell
node tools/extractor/extract-style-tokens.mjs VBtn VChip --out generated/style-tokens
```

## Update Vuetify

1. `npm view vuetify version` shows the latest release.
2. Copy `generated\style-tokens` to `generated\style-tokens-<old version>`. `pnpm extract` deletes only `style-tokens`, so the copy survives.
3. Set the new version in `package.json` (exact, without `^`), then run `pnpm install` and `pnpm extract`.
4. Compare the two folders. Files that exist only in the copy belong to components that no longer exist.

## Other sources in the installed package

| Question | File under `node_modules\vuetify` |
|---|---|
| Props, defaults, allowed values, slots, events | `dist\json\web-types.json` |
| Component SASS variables and layer structure | `lib\components\<VName>\_variables.scss`, `<VName>.sass` |
| Blueprint prop defaults | `lib\blueprints\md3.js` |
| Global scales: radius, spacing, type, breakpoints | `lib\styles\settings\` |

Usage guidance and live examples: vuetifyjs.com.
