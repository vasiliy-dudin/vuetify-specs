# Reference: compare a Figma component with real Vuetify

Renders a Vuetify component in a headless browser with the `md3` blueprint and the theme from the design tokens, measures it, and compares it with a component set in Figma. It never writes to Figma.

Needs Node 22 or newer, Chrome or Edge (another path: `CHROME_PATH`), and these folders next to this repository: `lenta-cs-design-tokens` (theme) and `omni-support-admin-frontend-master` with installed `node_modules` (Roboto and MDI fonts).

## Use

1. Render and measure Vuetify:

   ```powershell
   node tools/reference/render.mjs VBtn
   ```

2. Measure Figma: put the node IDs from `figma` of the scenario into `NODE_IDS` in the text of `figma-measure.js` and run it with the Figma tool `use_figma`. All sets must be on one page. Save the output to a file. Claude Code saves long outputs itself and shows the path.
3. Compare:

   ```powershell
   node tools/reference/compare.mjs VBtn <file from step 2>
   ```

## Output, `generated/reference/<scenario>`

| File | Content |
|---|---|
| `light.html`, `dark.html` | Page with all cases. Opens in a browser; hover and focus are not switched on there |
| `light.png`, `dark.png` | Screenshots with all states switched on |
| `vuetify.json` | Measured values |
| `report.md` | Differences, missing variants, binding problems |

## Scenario, `scenarios/<VName>.mjs`

| Field | Meaning |
|---|---|
| `component`, `slotText`, `textSelector` | Vuetify component, its text and the element that holds the text |
| `defaults` | Value of every axis when a matrix does not list it |
| `states` | For each state: `props` to add, or `pseudo` classes to switch on |
| `matrices` | Axis values to combine. Several small matrices instead of one full product |
| `figma` | Component sets: node ID, matrix, and how Figma properties map to axes. `only` limits the compared properties |

An axis is passed to the component as a prop with the same name; `state` is the exception.

Some components show hover only when they are clickable: VChip needs a `link` prop.

## Tolerances

In `differences.mjs`. Width 1 px, because Figma rounds text width up. Text position 0.2 px across and 0.5 px down. Colours 3 of 255 per channel, because Chrome rounds each transparent layer.

## Limits

- The component stands inside a flat `VCard`, so inherited text is `on-surface`.
- The fill is sampled 4 px from the left edge at mid-height. Gradients and split backgrounds are not covered.
- Only the first text and the outer surface are compared. Icons, loaders and inner parts are compared by eye on the screenshots.
- A focus ring is read from the border of `::after`, as VBtn draws it. Compare it as the last stroke in Figma.
- Animations are frozen at 600 ms.
