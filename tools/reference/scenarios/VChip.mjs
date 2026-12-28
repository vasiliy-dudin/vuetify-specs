import { COLOR_AXES, DENSITIES, PLAIN_FOCUS_VARIABLES, SIZES, VARIANTS, states as buttonStates } from './VBtn.mjs'

const COLORS = ['none', 'primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error']
const LAYOUT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']

const { default: base, hover, focus, disabled } = buttonStates
const ICON_PARTS = { prepend: '← Icon', append: '→ Icon', close: '_local icon' }
// VChipGroup marks the selected chip with this class. Its style needs the group around the chip, see caseClass.
const selected = { props: { class: 'v-chip--selected' } }
const states = { default: base, hover, focus, disabled, selected }

const CHIP_AXES = {
  Color: { axis: 'color', values: { ...COLOR_AXES.Color.values, None: 'none' } },
  Variant: COLOR_AXES.Variant,
  State: { axis: 'state', values: { ...COLOR_AXES.State.values, Selected: 'selected' } },
}

export default {
  component: 'VChip',
  slotText: 'Chip',
  caseClass: 'v-chip-group',
  textSelector: '.v-chip__content',
  parts: { prepend: '.v-chip__prepend .v-icon', append: '.v-chip__append .v-icon', close: '.v-chip__close .v-icon' },
  defaults: { color: 'none', variant: 'tonal', size: 'default', density: 'default', link: true, icons: 'none', state: 'default' },
  virtualAxes: {
    color: { none: {} },
    icons: {
      none: {},
      before: { prependIcon: 'mdi-plus' },
      after: { appendIcon: 'mdi-plus' },
      close: { closable: true },
      afterAndClose: { appendIcon: 'mdi-plus', closable: true },
    },
  },
  states,
  matrices: [
    { color: COLORS, variant: VARIANTS, state: Object.keys(states).filter(state => state !== 'focus') },
    { size: SIZES, density: DENSITIES },
    { color: COLORS, variant: VARIANTS, state: ['focus'] },
    { size: SIZES, icons: ['before', 'after', 'close', 'afterAndClose'] },
  ],
  figma: [
    // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
    { name: 'Chip NEW', nodeId: '15001:20323', frames: { dark: '15753:11172' }, shownLayers: ['← Icon', '→ Icon + gap'], matrix: 0, axes: CHIP_AXES },
    // The variant sets the colours, so only the layout of the base is compared.
    { name: 'base', nodeId: '15000:13094', matrix: 1, axes: { Size: { axis: 'size' }, Density: { axis: 'density' } }, only: LAYOUT_PROPERTIES, pixels: false },
    // Focus is a switch of the Default state in Figma, so it is measured on a temporary frame with instances.
    { name: 'Chip NEW, focus on', matrix: 2, axes: CHIP_AXES, fixedAxes: { state: 'focus' }, variablesOf: '15001:20323', shownLayers: ['Focus'], acceptedVariables: PLAIN_FOCUS_VARIABLES, variants: { State: 'Default' } },
    // Icons are off by default, so they are measured on temporary frames with instances.
    ...Object.entries({ 'icon on the left': 'before', 'icon on the right': 'after', 'close button': 'close', 'icon on the right and close button': 'afterAndClose' }).map(([title, icons]) => ({
      name: `base, ${title}`,
      matrix: 3,
      parts: ICON_PARTS,
      axes: { Size: { axis: 'size' }, Density: { axis: 'density' } },
      fixedAxes: { icons },
      only: LAYOUT_PROPERTIES,
      pixels: false,
    })),
  ],
  // Read by coverage.mjs: parts of selectors, or `prop:<name>`, that no case draws, each with its reason.
  notChecked: {
    '.v-avatar': 'the kit chip has no avatar, the slot can hold one',
    '.v-chip__filter': 'needs VChipGroup with filter; measured by hand on 2026-12-28, equal in all sizes',
    '.v-chip--label': 'the radius of md3 stays 2 with label',
    'prop:label': 'the radius of md3 stays 2 with label',
  },
}
