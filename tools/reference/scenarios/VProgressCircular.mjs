import { LOADER_VARIABLES } from './VBtn.mjs'

export const COLORS = ['none', 'primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error']
// Figma has the five named sizes and 20 px with a 2 px line, the size OSA uses most.
const SIZES = ['x-small', 'small', 'default', 'large', 'x-large', '20']
const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))
// Vuetify has no single prop for these looks; `flat` is md3, `ring` is Vuetify without md3.
const SHAPES = {
  'flat': {},
  'flat-straight': { rounded: false },
  'ring': { variant: null, rounded: false },
  'ring-round': { variant: null },
  'wavy': { shape: 'wavy' },
}
const FIGMA_SHAPES = { 'Flat': 'flat', 'Flat Straight': 'flat-straight', 'Ring': 'ring', 'Ring Round': 'ring-round', 'Wavy': 'wavy' }
// REST renders a node in its own mode only, so Dark is read from frames of instances in Dark mode next to the set.
const DARK_FLAT = '15755:61'
const DARK_OTHER_SHAPES = '15902:15476'

const figmaTarget = shape => ({
  name: `Progress / Circular, ${shape}`,
  nodeId: '6586:47016',
  frames: { dark: shape === 'Flat' ? DARK_FLAT : DARK_OTHER_SHAPES },
  matrix: 0,
  variants: { Shape: shape },
  axes: { Color: { axis: 'color', values: FIGMA_COLORS }, Size: { axis: 'size' }, Shape: { axis: 'shape', values: { [shape]: FIGMA_SHAPES[shape] } } },
  // The arc and its colours are drawn by strokes of ellipses that compare.mjs does not read: pixels.mjs checks them.
  only: ['width', 'height', 'textVisible'],
})

export default {
  component: 'VProgressCircular',
  slotText: '',
  caseWidth: 100,
  textSelector: '.v-progress-circular__content',
  parts: {},
  // The wave moves by an animation, so it is drawn at rest.
  reducedMotion: true,
  // Figma draws a fixed arc of 25 %, close to a frame of the endless animation, so the value is fixed too.
  props: { modelValue: 25 },
  defaults: { color: 'none', size: 'default', shape: 'flat', state: 'default' },
  virtualAxes: { color: { none: {} }, size: { 20: { size: 20, width: 2 } }, shape: SHAPES },
  states: { default: {} },
  notChecked: {
    '--indeterminate': 'one frame of the animation is drawn, an arc of 25 %',
    '--disable-shrink': 'animation',
    '--revealing': 'animation',
    '--no-transition': 'animation',
    '__content': 'the slot in the middle is empty',
    'prop:indeterminate': 'one frame of the animation is drawn, an arc of 25 %',
    'prop:reveal': 'animation',
    'prop:rotate': 'the turn of the instance',
    'prop:bgColor': 'not built: other colour of the track, the fill of Underlay in an instance',
  },
  matrices: [{ color: COLORS, size: SIZES, shape: Object.keys(SHAPES) }],
  acceptedVariables: LOADER_VARIABLES,
  figma: Object.keys(FIGMA_SHAPES).map(figmaTarget),
}
