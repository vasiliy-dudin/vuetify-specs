export const COLORS = ['primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error', 'default']
export const VARIANTS = ['elevated', 'flat', 'tonal', 'outlined', 'text', 'plain']
export const SIZES = ['x-small', 'small', 'default', 'large', 'x-large']
export const DENSITIES = ['default', 'comfortable', 'compact']

const PARTS = { prepend: '← Icon', append: '→ Icon', loader: 'Loader' }
const LAYOUT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']

// Read by variables.mjs: the role is right and only the source of the opacity differs, each with its reason.
export const LOADER_VARIABLES = { 'stroke of Underlay: border/default': 'border-color at .12, a number in the CSS of VProgressCircular; border/default has the same value' }

// Focus is a switch in Figma, and a switch cannot change the opacity of another layer.
export const PLAIN_FOCUS_VARIABLES = Object.fromEntries(['Text', 'Vector'].flatMap(layer => ['<color>', 'default'].map(role =>
  [`text or icon of ${layer}: schemes/${role}`, 'plain: Vuetify makes the content opaque on focus, a switch in Figma cannot'])))

export const states = {
  default: {},
  hover: { pseudo: ['hover'] },
  focus: { pseudo: ['focus', 'focus-visible'] },
  active: { props: { active: true } },
  disabled: { props: { disabled: true } },
  loading: { props: { loading: true } },
}

const figmaColors = colors => Object.fromEntries(colors.map(color => [color[0].toUpperCase() + color.slice(1), color]))
const FIGMA_VARIANTS = Object.fromEntries(VARIANTS.map(variant => [variant[0].toUpperCase() + variant.slice(1), variant]))

export const COLOR_AXES = {
  Color: { axis: 'color', values: figmaColors(COLORS) },
  Variant: { axis: 'variant', values: FIGMA_VARIANTS },
  State: { axis: 'state', values: Object.fromEntries(Object.keys(states).map(state => [state[0].toUpperCase() + state.slice(1), state])) },
}

// `None` of the kit buttons is a button without colour. md3 makes a button primary when color is left out, so it needs null.
export const BUTTON_COLORS = COLORS.map(color => color === 'default' ? 'none' : color)
export const NO_COLOR = { none: { color: null } }
export const BUTTON_COLOR_AXES = { ...COLOR_AXES, Color: { axis: 'color', values: figmaColors(BUTTON_COLORS) } }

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
    color: NO_COLOR,
    stacked: { false: {}, true: { stacked: true } },
    icons: { none: {}, before: { prependIcon: 'mdi-plus' }, both: { prependIcon: 'mdi-plus', appendIcon: 'mdi-plus' } },
  },
  states,
  matrices: [
    { color: BUTTON_COLORS, variant: VARIANTS, state: Object.keys(states).filter(state => state !== 'focus') },
    { size: SIZES, density: DENSITIES, stacked: ['false', 'true'] },
    { size: SIZES, density: DENSITIES, icons: ['both'] },
    { size: SIZES, density: DENSITIES, stacked: ['true'], icons: ['before'] },
    { color: BUTTON_COLORS, variant: VARIANTS, state: ['focus'] },
  ],
  figma: [
    {
      name: 'Button NEW',
      nodeId: '14986:4506',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15753:29608' },
      shownLayers: ['← Icon', '→ Icon'],
      matrix: 0,
      parts: PARTS,
      axes: BUTTON_COLOR_AXES,
    },
    // Focus is a switch of the Default state in Figma, so it is measured on a temporary frame with instances.
    { name: 'Button NEW, focus on', matrix: 4, axes: BUTTON_COLOR_AXES, fixedAxes: { state: 'focus' }, variablesOf: '14986:4506', shownLayers: ['Focus'], acceptedVariables: PLAIN_FOCUS_VARIABLES, variants: { State: 'Default' } },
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
  // Read by coverage.mjs. Values were measured in Chrome on 2026-12-28.
  acceptedVariables: LOADER_VARIABLES,
  notChecked: {
    'state:hover+active': 'not built: hover on an active button makes the overlay darker',
    'state:focus+active': 'not built: an active button with the focus ring',
    'state:focus+loading': 'not built: a loading button with the focus ring',
    'state:active+disabled': 'not built: disabled with the overlay of active',
    'state:active+loading': 'not built: loading with the overlay of active',
    'state:disabled+loading': 'not built: a loader in a disabled button',
    '--block': 'the width of the instance',
    'prop:block': 'the width of the instance',
    '.v-btn--flat': 'same look as variant flat',
    'prop:flat': 'same look as variant flat',
    '.v-btn[aria-haspopup="menu"]': 'a button with an open menu looks like active, also on hover and focus',
    '.v-btn--active:hover': 'the kit has no state for hover on an active button',
    '.v-btn--active:focus-visible': 'the kit has no state for focus on an active button',
    '.v-btn--elevated:active': 'the kit has no pressed state; the shadow is that of the state default',
    '.v-btn--disabled:hover': 'same look as disabled',
    '.v-btn--loading .v-btn__prepend': 'icons keep their place and get opacity 0, the same as the layers in Figma',
    '.v-btn--loading .v-btn__append': 'icons keep their place and get opacity 0, the same as the layers in Figma',
    '.v-btn--stacked .v-btn__append': 'mirrors the icon above the text, which is measured',
    '.v-icon--start': 'an icon inside the text has the margins of prepend-icon',
    '.v-icon--end': 'an icon inside the text has the margins of append-icon',
    '.v-btn--slim': 'side padding 8 instead of 16; to be decided with VCard, whose actions set it',
    'prop:slim': 'side padding 8 instead of 16; to be decided with VCard, whose actions set it',
    '.v-btn--border': 'not built: a second border beside the variant outlined',
    'prop:border': 'not built: a second border beside the variant outlined',
    '.v-btn--rounded': 'only for rounded without a value; md3 sets xl',
    'prop:rounded': 'the radius is overridden in an instance',
    'prop:tile': 'the radius is overridden in an instance',
    '.v-btn--spaced': 'only moves the text and icons of a wide button',
    'prop:spaced': 'only moves the text and icons of a wide button',
    '.v-ripple__container': 'animation of a click',
    '.v-btn--absolute': 'placement on the page',
    '.v-btn--fixed': 'placement on the page',
    'prop:readonly': 'no look of its own',
    'prop:text': 'content',
    'prop:activeColor': 'another colour of the same variants',
    'prop:baseColor': 'another colour of the same variants',
    'prop:elevation': 'not built: md3 levels of the variant elevated only',
    'prop:hoverElevation': 'not built: md3 levels of the variant elevated only',
    'prop:height': 'the kit has the heights of size and density only',
  },
}
