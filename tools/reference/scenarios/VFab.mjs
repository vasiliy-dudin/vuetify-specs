import button, { BUTTON_COLORS, BUTTON_COLOR_AXES, DENSITIES, LOADER_VARIABLES, NO_COLOR, SIZES, VARIANTS, states as buttonStates } from './VBtn.mjs'

const { default: base, hover, disabled, loading } = buttonStates
// VFab has no Active state: its prop active shows or hides the button.
const states = { default: base, hover, disabled, loading }
// In Figma the icon of both kinds is the layer ← Icon; in Vuetify it is the content icon, or the prepend icon when extended.
const PARTS = { icon: '← Icon', loader: 'Loader' }
const LAYOUT_PROPERTIES = ['width', 'height']
// Without extended the text of the tool is the icon, so its font is not compared.
const LOOK_PROPERTIES = [...LAYOUT_PROPERTIES, 'fill', 'radius', 'strokes', 'shadow', 'textVisible', 'textColor']
const TEXT_PROPERTIES = [...LAYOUT_PROPERTIES, 'textLeft', 'textCenterY', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']
const BASE_AXES = { Extended: { axis: 'extended', values: { False: 'false', True: 'true' } }, Size: { axis: 'size' }, Density: { axis: 'density' } }

export default {
  component: 'VFab',
  slotText: '',
  caseWidth: 180,
  // VFab wraps a VBtn, which carries the look and the states.
  rootSelector: '.v-btn',
  textSelector: '.v-btn__content',
  parts: { icon: '.v-btn__prepend .v-icon, .v-btn__content .v-icon', loader: '.v-progress-circular' },
  // The loader spins, so pixels.mjs masks it; its size and colour are compared by compare.mjs.
  animatedParts: ['loader'],
  defaults: { color: 'primary', variant: 'elevated', size: 'default', density: 'default', extended: 'false', state: 'default' },
  virtualAxes: {
    color: NO_COLOR,
    extended: { false: { icon: 'mdi-plus' }, true: { extended: true, prependIcon: 'mdi-plus', text: 'Fab' } },
  },
  states,
  matrices: [
    { color: BUTTON_COLORS, variant: VARIANTS, state: Object.keys(states) },
    { size: SIZES, density: DENSITIES, extended: ['false'] },
    { size: SIZES, density: DENSITIES, extended: ['true'] },
  ],
  acceptedVariables: LOADER_VARIABLES,
  notChecked: {
    ...button.notChecked,
    'state:hover+disabled': 'not built: VFab, unlike VBtn, lets a disabled button react to the pointer',
    'state:hover+loading': 'not built: VFab, unlike VBtn, lets a loading button react to the pointer',
    ':focus': 'not built: focus ring, as in the kit buttons',
    '.v-btn--active': 'VFab hands no active to its button: its prop active shows or hides it',
    'prop:active': 'shows or hides the button',
    '.v-btn--stacked': 'not built: icon above the text',
    'prop:stacked': 'not built: icon above the text',
    '.v-btn__append': 'not built: icon after the text of an extended button',
    'prop:appendIcon': 'not built: icon after the text of an extended button',
    '.v-fab--': 'placement on the page',
  },
  figma: [
    {
      name: 'Fab',
      nodeId: '15689:17181',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15755:18733' },
      matrix: 0,
      parts: PARTS,
      axes: { Color: BUTTON_COLOR_AXES.Color, Variant: BUTTON_COLOR_AXES.Variant, State: BUTTON_COLOR_AXES.State },
      only: LOOK_PROPERTIES,
    },
    // The base owns layout only; its parent sets colours, radius and shadow.
    { name: 'Fab / base', nodeId: '15689:16516', matrix: 1, parts: PARTS, axes: BASE_AXES, variants: { Extended: 'False' }, only: LAYOUT_PROPERTIES, pixels: false },
    { name: 'Fab / base, extended', nodeId: '15689:16516', matrix: 2, parts: PARTS, axes: BASE_AXES, variants: { Extended: 'True' }, only: TEXT_PROPERTIES, pixels: false },
  ],
}
