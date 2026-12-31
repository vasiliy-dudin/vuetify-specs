# Reference: compare a Figma component with real Vuetify

Renders a Vuetify component in a headless browser with the `md3` blueprint and the theme from the design tokens, measures it, and compares it with a component set in Figma. It never writes to Figma.

Needs Node 22 or newer, Chrome or Edge (another path: `CHROME_PATH`), and these folders next to this repository: `lenta-cs-design-tokens` (theme) and `omni-support-admin-frontend-master` with installed `node_modules` (Roboto and MDI fonts).

## Use

1. Render and measure Vuetify:

   ```powershell
   node tools/reference/render.mjs VBtn
   ```

2. Check that the scenarios draw everything that Vuetify can draw: values of props, pairs of states, rules of `vuetify.css`:

   ```powershell
   node tools/reference/coverage.mjs VBtn
   ```

   Add what it lists to a scenario, or to `notChecked` of the scenario with the reason. It takes a component, not a scenario: VBtn covers the scenarios VBtn and VBtnIcon.
3. Compare numbers and variable bindings. The script reads the component sets through the Figma REST API, so no measurement passes through the agent's context:

   ```powershell
   node tools/reference/compare.mjs VBtn
   ```

   Frames with instances, such as those for icons or focus, are added by their node IDs: `compare.mjs VBtn 1:2 3:4`. A file with the output of `figma-measure.js` still works in place of the IDs, see "Measuring with use_figma".
4. Compare pixels, through the Figma REST API. The script downloads the images itself, so they do not pass through the agent's context, and prints only a short summary:

   ```powershell
   node tools/reference/pixels.mjs VBtn
   ```

5. Check that the variables mean the same as in Vuetify:

   ```powershell
   node tools/reference/variables.mjs VBtn
   ```

Step 3 compares numbers and variable bindings in both modes; step 4 compares the drawn pictures; step 5 compares where the colours come from. They catch different mistakes: run all three. Equal colours in steps 3 and 4 do not prove that the right variable is bound.

Before a component is built, `node tools/reference/spec.mjs VBtn` prints a draft of its spec sheet: `md3` defaults, also those set inside other components, props that change the look, the rules of `vuetify.css` for the component, what its code adds to them, the props and rules that parents give it, the theme values that these rules read, sources. See "Spec sheet" in the kit's docs 06.

`compare.mjs`, `pixels.mjs` and `coverage.mjs` stop when the measurement of Vuetify is older than the scripts, the scenario, the theme or Vuetify (`inputs.sha256`). Run `render.mjs` again then: an old measurement once hid a mistake in the engine.

## Theme

`theme.mjs` reads `dist/vuetify-theme.js` of the design tokens: the colours and variables of both themes, custom ones included, go to Vuetify as they are. Any other section in that file, such as `defaults`, stops the scripts, because it would be ignored without notice.

## Coverage

`coverage.mjs` answers one question: does Vuetify have a variant, state or part that no case draws. The first line of the report is COMPLETE or NOT COMPLETE. It checks:

- **Values of props.** Every value that `web-types.json` allows, such as the seven of `variant`. A value counts as drawn when a case sets it, or when it is the default of `md3` or of the component. Props without a list of values are listed when no case sets them; props of place, width and motion are left out (`PLACE_PROPS` in `completeness.mjs`).
- **Pairs of states.** It renders every two states of the scenario together, such as error and focus, in every variant, and reports a pair whose look equals no drawn state (Light only, `state-pairs.mjs`). Pairs that cannot exist are skipped: focus on a disabled component, hover where the browser sends no pointer events. For several scenarios of one component it takes the states of the first.
- **Rules.** Every rule for the component in `vuetify.css`, the file the browser gets, needs a rendered case with a visible element that it styles. Rules of the components it is built on count too: VTextField takes its props from VInput and VField, and its look is written there.

What is left out needs a reason in `notChecked`. Begin it with `not built:` when Vuetify has something that the kit lacks. The report repeats these, and every missing value of a prop, in "Vuetify has it, the kit does not": pass that list on to the user. Tested on 2026-12-28 with the scenario of VTextField as it was before: it named `solo`, `solo-filled`, `solo-inverted`, `plain` and the error in focus, which had been missed. It does not use `generated/style-tokens`: that output leaves out and merges rules, see the kit's docs 04.

`vuetify.css` is not the only source of the look. Colours come from classes generated from the theme, other values from the code and from parents; the list of unset props and `spec.mjs` cover those.

It says that a style is drawn, not that Figma matches it: that is the job of step 3. On 2026-12-28 its answer was compared with the rules that Chrome itself reports as applied (`CSS.getMatchedStylesForNode`): the same 141 rules in the five scenarios, on a part of the cases of the larger ones.

- Styles that apply inside another component are only named by their parent. `spec.mjs` lists them.
- Components nested inside, such as VIcon in VBtn, have rules of their own that are not listed.
- Rules for print, forced colours, reduced motion and right-to-left are left out. A rule in a container query is always listed as not drawn.
- Content that Vuetify moves to the end of the page, such as an open menu, is not found.

## Variables of Figma

REST gives the IDs of variables but not their names and values. They are in `figma-variables.json`. When the tokens change, `compare.mjs` warns that the table is old: run `export-figma-variables.js` with the Figma tool `use_figma` (it only reads), then `node tools/reference/save-figma-output.mjs --variables`. If Figma itself is behind the tokens, saving names the colours, and the warning stays until the variables are updated in Figma and exported again.

"Binding problems" in the report also names what is drawn but not compared: gradients and images, effects other than a drop shadow, blend modes, unequal corners. Check these by eye. Paddings without a variable and small extra layers are not reported; only `pixels.mjs` can show such layers.

## Measuring with use_figma

The way without a REST token. Put the node IDs from `figma` of the scenario into `NODE_IDS` and the layer names of `parts` into `PART_NAMES` in the text of `figma-measure.js` and run it with `use_figma`. All sets must be on one page. The output is limited to 64 KB, so measure large sets one by one. Save the output with `node tools/reference/save-figma-output.mjs <file>`: it takes the latest output of this script from the newest Claude Code session transcript (`~/.claude/projects`), so the output is never retyped. A second argument names another transcript. Then `node tools/reference/compare.mjs VBtn <file>`. On 2026-12-28 both ways gave the same report for 7 sets. This way costs the agent up to 57,000 characters per measurement instead of a report of 300 to 1,700, and does not name the looks that are not compared, so use it only when REST is unavailable.

## Meaning of the variables

`variables.mjs` renders the scenario in a marker theme (`marker-theme.mjs`): every colour role and every opacity gets a value of its own. The value of each Figma variable is computed in the same theme by the resolver of `lenta-cs-design-tokens`, from the formula of its token. Two variables that look the same in the real theme differ here, so a Figma layer matches only when its variable comes from the same role and the same opacity as the colour in Vuetify. It reads the real layers and never writes to Figma.

The column "Wrong" of the report:

| Value | Meaning | What to do |
|---|---|---|
| `colour` | another role, or a value that does not come from the theme | bind the variable of the column "Vuetify draws" |
| `opacity` | the right role with an opacity from another source | bind the right variable or propose a token; when Vuetify writes the opacity as a number, add the place to `acceptedVariables` of the scenario with the reason |
| `purpose` | the right value, but the variable is made for something else, such as `tonal/*` on a state layer (`variable-purpose.mjs`) | bind the variable with the same value and the right purpose |

- `text/*` counts as `on-surface` with an opacity (decision D12 of the kit), so black in place of `on-surface` is not reported.
- `tokenGroups` of a scenario names the token groups of the component itself, such as `input`. Other groups are reported.
- `variablesOf` with `shownLayers` checks layers that a switch hides by default, such as Focus, without a temporary frame.
- Targets with `pixels: false` are skipped: their parent sets the colours. Shadows are effect styles: see "Shadows and old styles".

For a component without a scenario, `node tools/reference/bindings.mjs <node ID> [token group]` lists every bound variable by place and marks deleted variables, colours without a variable and wrong purposes. It does not know Vuetify: compare its list with the component by hand, or write the scenario.

`compare.mjs` also reports a radius, an opacity or a font size that is typed and not bound.

## Shadows and old styles

A shadow in the kit is one of the effect styles `elevation/1`–`5`. `compare.mjs` and `bindings.mjs` report any other: a shadow without a style, or a style of the old scale such as `elevation-OLD/16`. The right level comes from Vuetify: `compare.mjs` compares it for a component with a scenario, and `spec.mjs` prints the level next to each `box-shadow` rule, such as `[= elevation/5]`. A rule alone can be overridden, so measure the level in the browser.

`node tools/reference/audit.mjs [text]` checks every component of the file, also those without a scenario: shadows, deleted variables, colours, radii, opacities and fonts without a variable. The text keeps the problems that contain it: `audit.mjs shadow`. It does not know which value is right. It reads the whole file, so run it once and save the output; Figma limits the number of requests per minute.

## Pixel comparison

Needs a Figma personal access token with the scope `file_content:read`. Put the line `FIGMA_TOKEN=<token>` in `.env` in the root of this repository (ignored by git), or set the environment variable `FIGMA_TOKEN`. The file is the kit branch `vuetify-md3`; `FIGMA_FILE_KEY` sets another one.

- Light: the variants of the component set (`nodeId`), drawn in the mode the set has on the canvas.
- Dark: REST renders a node only in the mode it has in the file. A target therefore needs `frames: { dark: '<node ID>' }`, a frame whose children are instances of the variants with the Dark mode set on the frame. `frames.light` does the same for Light, for example for the focus switch. A target without a node for a theme is reported as "not checked".
- Each Figma image is put on the colour that Vuetify has next to the component, and compared with the crop of `light.png` or `dark.png` at scale 2. Run `render.mjs` again first if `vuetify.json` is older than this feature: the crop needs the position of each case.
- Texts are masked, with 2 device pixels around them: Chrome and Figma draw glyphs differently, and text values are compared in step 3. Parts listed in `animatedParts` of the scenario, such as the spinning loader of VBtn, are masked too: Vuetify draws them at a different angle in every screenshot. Everything else counts: fills, borders, dividers, icons, arcs, radius.
- A pixel differs when, in some colour channel, it lies more than 16 of 255 outside the range of the pixels within 1 device pixel of the same point in the other image, checked in both directions. A smoothed edge blends its neighbours and stays inside that range; a missing line has no such neighbours on the side that lacks it. The left half is aligned left and the right half right, because a width that hugs text can differ by 1 px.
- A variant fails when touching differing pixels form a group of more than 8, or when any pixel differs by more than 96. Calibrated on 2026-12-27 on Chip NEW and Button NEW in both themes: edges leave groups of up to 6 pixels with differences up to 47; planted defects (a 1 px line, a 2×2 px dot, a square corner, a shift of 1 px) give groups of 5–138 pixels with differences of 127 and more.
- Output in `generated/reference/<scenario>`: `pixels.md` with all failures, `pixels/<rank>.png` for the 30 worst (Vuetify, Figma, differing pixels in red), `figma/` with the downloaded images.
- Colour differences of about 20 or less are not reliably caught here: they are the job of step 3, with a tolerance of 3.
- The run prints its stages with seconds to stderr and stops itself after 10 minutes, naming the stage. Every Figma request has a 60 s limit and up to 3 attempts, and every browser command a 180 s limit, so nothing waits for ever. A normal run takes under a minute, mostly for downloading the images.

## Output, `generated/reference/<scenario>`

| File | Content |
|---|---|
| `light.html`, `dark.html` | Page with all cases. Opens in a browser; hover and focus are not switched on there |
| `light.png`, `dark.png` | Screenshots with all states switched on |
| `vuetify.json`, `inputs.sha256` | Measured values, and the hash of what they depend on |
| `report.md` | Differences, missing variants, binding problems, and targets that are not in the Figma output ("Not measured", also printed to stderr), such as frames of instances that no longer exist |

## Scenario, `scenarios/<VName>.mjs`

| Field | Meaning |
|---|---|
| `component`, `slotText`, `textSelector` | Vuetify component, its text and the element that holds the text. `':scope'`: the component holds its text itself |
| `children` | Components inside the default slot, as `{ component, props }`: the checkboxes of `VCheckboxGroup`. Drawn after `slotText`, the same in every case |
| `stateSelector` | Element that gets the hover or focus, when it is not the component itself, as `.v-field` in VTextField |
| `rootSelector` | Optional element to measure and to put in a state, when the component wraps it, such as `.v-btn` inside VFab |
| `caseClass` | Optional class of the element around the component, for styles that a parent gives, such as `v-chip-group`. It gives only the rules of the parent, not the props that the parent sets in code |
| `defaults` | Value of every axis when a matrix does not list it |
| `props` | Optional props that every case gets, such as a fixed `modelValue` |
| `parts` | Selectors of inner parts to measure: icons, loader |
| `notChecked` | Optional parts of selectors, `prop:<name>`, `prop:<name>=<value>` or `state:<a>+<b>` that no case draws, each with its reason, for `coverage.mjs`: `{ '.v-chip--label': 'why' }`. `not built: …` marks what the kit lacks |
| `figmaOnlyVariables` | Colours that only Figma draws, because it has no other way to get the look, each with its reason, for `variables.mjs`: `{ 'fill of Label on border: schemes/surface': 'why' }`. Another variable in the same place is still reported. A target can have its own list |
| `reducedMotion` | `true` when a script, not CSS, moves the component, such as the wave of VProgressLinear: the page asks for less motion, so Vuetify draws it at rest |
| `virtualAxes` | Axes that stand for several props, or for a prop that Figma writes as text |
| `states` | For each state: `props` to add, or `pseudo` classes to switch on |
| `matrices` | Axis values to combine. Several small matrices instead of one full product |
| `figma` | Component sets: node ID, matrix, and how Figma properties map to axes. `only` limits the compared properties, `parts` maps part names to Figma layer names. A target without a node ID is found by the name of its frame |
| `variants` of a `figma` target | Optional Figma property values that pick the variants of the target, such as `{ Extended: 'True' }`, when two targets share one set |
| `frames` of a `figma` target | Frames of instances for the pixel comparison, `{ light, dark }`, see "Pixel comparison" |

An axis is passed to the component as a prop with the same name; `state` is the exception.

Some components show hover only when they are clickable: VChip needs a `link` prop.

## Tolerances

In `differences.mjs`. Width 1 px, because Figma rounds text width up. Icons and loaders 0.6 px. Text position 0.2 px across and 0.5 px down. Colours 3 of 255 per channel, because Chrome rounds each transparent layer.

## How Figma layers are read

- Layers as large as the component form the surface: the component, then its nested base.
- Covering layers above the base, such as `State` or `Focus`, are overlays. Their fill is drawn over the background and the text, and their stroke is compared last.
- A state layer below the base, as in `Fab`, is part of the surface.
- The opacity of a colour comes from its variable in the compared mode. Figma repeats it in the paint, but only for the mode of the page.

## Limits

- The component stands inside a flat `VCard`, so inherited text is `on-surface`.
- The fill is sampled 4 px from the left edge at mid-height. Gradients and split backgrounds are not covered.
- The text colour of Vuetify is computed without the overlay that Vuetify draws over the text. The difference stays within the tolerance.
- Only the first text, the outer surface and the listed `parts` are compared. Of a part only its box is compared, not its colour or drawing.
- A component without text, such as an icon button, is compared by the colour of its icon: `textSelector` points to the icon, and `slotText` is empty.
- Hidden optional parts, such as icons, are not in the component set. Measure them on a temporary frame with instances: it needs approval to write to Figma.
- A focus ring is read from the border of `::after`, as VBtn draws it. Compare it as the last stroke in Figma.
- Animations are frozen at 600 ms.
- Pixel comparison: shadows outside the component box are not compared; icons of a component without text (`textSelector` points to the icon) are masked like text.
