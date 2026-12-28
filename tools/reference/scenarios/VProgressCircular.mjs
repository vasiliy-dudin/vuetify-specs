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
