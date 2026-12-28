import { LOADER_VARIABLES } from './VBtn.mjs'

export const COLORS = ['none', 'primary', 'secondary', 'tertiary', 'info', 'success', 'warning', 'error']
// Figma has the five named sizes and 20 px with a 2 px line, the size OSA uses most.
const SIZES = ['x-small', 'small', 'default', 'large', 'x-large', '20']
const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))

export default {
  component: 'VProgressCircular',
  slotText: '',
  caseWidth: 100,
  textSelector: '.v-progress-circular__content',
  parts: {},
  // Figma draws a fixed arc of 25 %, close to a frame of the endless animation, so the value is fixed too.
  props: { modelValue: 25 },
  defaults: { color: 'none', size: 'default', state: 'default' },
  virtualAxes: { color: { none: {} }, size: { 20: { size: 20, width: 2 } } },
  states: { default: {} },
  notChecked: {
    '--indeterminate': 'one frame of the animation is drawn, an arc of 25 %',
    '--disable-shrink': 'animation',
    '--revealing': 'animation',
    '--no-transition': 'animation',
    '__content': 'the slot in the middle is empty',
    '__overlay': 'drawn as an SVG shape, compared by pixels',
    'prop:indeterminate': 'one frame of the animation is drawn, an arc of 25 %',
    'prop:reveal': 'animation',
    'prop:rotate': 'the turn of the instance',
    'prop:rounded': 'not built: ends of the arc, the value of md3 is drawn',
    'prop:shape': 'not built: wavy arc',
    'prop:variant': 'not built: split, a gap between arc and track',
    'prop:bgColor': 'not built: other colour of the track',
  },
  matrices: [{ color: COLORS, size: SIZES }],
  acceptedVariables: LOADER_VARIABLES,
  figma: [
    {
      name: 'Progress / Circular',
      nodeId: '6586:47016',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15755:61' },
      matrix: 0,
      axes: { Color: { axis: 'color', values: FIGMA_COLORS }, Size: { axis: 'size' } },
      // The arc and its colours are drawn by strokes of ellipses that compare.mjs does not read: pixels.mjs checks them.
      only: ['width', 'height', 'textVisible'],
    },
  ],
}
