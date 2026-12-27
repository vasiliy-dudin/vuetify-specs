import { COLOR_AXES, DENSITIES, SIZES, VARIANTS, states as buttonStates } from './VBtn.mjs'

const COLORS = ['none', 'primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error']
const LAYOUT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']

const { default: base, hover, focus, disabled } = buttonStates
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
  parts: {},
  defaults: { color: 'none', variant: 'tonal', size: 'default', density: 'default', link: true, state: 'default' },
  virtualAxes: { color: { none: {} } },
  states,
  matrices: [
    { color: COLORS, variant: VARIANTS, state: Object.keys(states).filter(state => state !== 'focus') },
    { size: SIZES, density: DENSITIES },
    { color: COLORS, variant: VARIANTS, state: ['focus'] },
  ],
  figma: [
    // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
    { name: 'Chip NEW', nodeId: '15001:20323', frames: { dark: '15753:11172' }, matrix: 0, axes: CHIP_AXES },
    // The variant sets the colours, so only the layout of the base is compared.
    { name: 'base', nodeId: '15000:13094', matrix: 1, axes: { Size: { axis: 'size' }, Density: { axis: 'density' } }, only: LAYOUT_PROPERTIES, pixels: false },
    // Focus is a switch of the Default state in Figma, so it is measured on a temporary frame with instances.
    { name: 'Chip NEW, focus on', matrix: 2, axes: CHIP_AXES, fixedAxes: { state: 'focus' } },
  ],
}
