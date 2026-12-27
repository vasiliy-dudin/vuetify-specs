export const COLORS = ['primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error', 'default']
export const VARIANTS = ['elevated', 'flat', 'tonal', 'outlined', 'text', 'plain']
export const SIZES = ['x-small', 'small', 'default', 'large', 'x-large']
export const DENSITIES = ['default', 'comfortable', 'compact']

const PARTS = { prepend: '← Icon', append: '→ Icon', loader: 'Loader' }
const LAYOUT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']

export const states = {
  default: {},
  hover: { pseudo: ['hover'] },
  focus: { pseudo: ['focus', 'focus-visible'] },
  active: { props: { active: true } },
  disabled: { props: { disabled: true } },
  loading: { props: { loading: true } },
}

const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))
const FIGMA_VARIANTS = Object.fromEntries(VARIANTS.map(variant => [variant[0].toUpperCase() + variant.slice(1), variant]))

export const COLOR_AXES = {
  Color: { axis: 'color', values: FIGMA_COLORS },
  Variant: { axis: 'variant', values: FIGMA_VARIANTS },
  State: { axis: 'state', values: Object.fromEntries(Object.keys(states).map(state => [state[0].toUpperCase() + state.slice(1), state])) },
}

export default {
  component: 'VBtn',
  slotText: 'Button',
  caseWidth: 220,
  textSelector: '.v-btn__content',
  parts: { prepend: '.v-btn__prepend .v-icon', append: '.v-btn__append .v-icon', loader: '.v-progress-circular' },
  // The loader spins, so pixels.mjs masks it; its size and colour are compared by compare.mjs.
  animatedParts: ['loader'],
  defaults: { color: 'primary', variant: 'elevated', size: 'default', density: 'default', stacked: 'false', icons: 'none', state: 'default' },
  virtualAxes: {
    stacked: { false: {}, true: { stacked: true } },
    icons: { none: {}, before: { prependIcon: 'mdi-plus' }, both: { prependIcon: 'mdi-plus', appendIcon: 'mdi-plus' } },
  },
  states,
  matrices: [
    { color: COLORS, variant: VARIANTS, state: Object.keys(states).filter(state => state !== 'focus') },
    { size: SIZES, density: DENSITIES, stacked: ['false', 'true'] },
    { size: SIZES, density: DENSITIES, icons: ['both'] },
    { size: SIZES, density: DENSITIES, stacked: ['true'], icons: ['before'] },
    { color: COLORS, variant: VARIANTS, state: ['focus'] },
  ],
  figma: [
    {
      name: 'Button NEW',
      nodeId: '14986:4506',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15753:29608' },
      matrix: 0,
      parts: PARTS,
      axes: COLOR_AXES,
    },
    // Focus is a switch of the Default state in Figma, so it is measured on a temporary frame with instances.
    { name: 'Button NEW, focus on', matrix: 4, axes: COLOR_AXES, fixedAxes: { state: 'focus' } },
    {
      name: 'Button / base',
      nodeId: '14986:4452',
      matrix: 1,
      axes: { Size: { axis: 'size' }, Density: { axis: 'density' }, Stacked: { axis: 'stacked' } },
      // The base owns layout only; its parent sets colours, radius and shadow.
      only: LAYOUT_PROPERTIES,
      pixels: false,
    },
    // Icons are off by default, so they are measured on temporary frames with instances.
    ...[['icons on both sides', 2, 'both'], ['stacked with an icon', 3, 'before']].map(([title, matrix, icons]) => ({
      name: `Button / base, ${title}`,
      matrix,
      parts: PARTS,
      axes: { Size: { axis: 'size' }, Density: { axis: 'density' }, Stacked: { axis: 'stacked' } },
      fixedAxes: { icons },
      only: LAYOUT_PROPERTIES,
      pixels: false,
    })),
  ],
}
