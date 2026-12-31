import { COLORS } from './VProgressCircular.mjs'

// Values of the kit: a bar of 25 %, a buffer of 60 %, and the frame of the endless animation at 600 ms, where the engine freezes it.
export const TONAL_REASON = 'the colour at .12, a number in the CSS of VProgressLinear; tonal/* has the same value'
export const TYPES = { determinate: { modelValue: 25 }, buffer: { modelValue: 25, bufferValue: 60 }, indeterminate: { indeterminate: true } }
export const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))
export const FIGMA_TYPES = { Determinate: 'determinate', Buffer: 'buffer', Indeterminate: 'indeterminate' }
const FLAT = { Shape: 'Flat' }
const AXES = { Color: { axis: 'color', values: FIGMA_COLORS }, Type: { axis: 'type', values: FIGMA_TYPES }, Shape: { axis: 'shape', values: { Flat: 'flat' } } }
// Stripes and dots do nothing in Indeterminate of the kit.
const VALUE_AXES = { ...AXES, Type: { axis: 'type', values: { Determinate: 'determinate', Buffer: 'buffer' } } }

export default {
  component: 'VProgressLinear',
  slotText: '',
  // The bar is 200 px wide, plus 16 px of padding on both sides of a case.
  caseWidth: 232,
  textSelector: '.v-progress-linear__content',
  parts: {},
  defaults: { type: 'determinate', color: 'none', shape: 'flat', look: 'plain', state: 'default' },
  virtualAxes: { color: { none: {} }, type: TYPES, look: { plain: {}, striped: { striped: true }, stream: { stream: true } } },
  states: { default: {} },
  matrices: [
    { color: COLORS, type: Object.keys(TYPES) },
    { color: COLORS, type: ['determinate', 'buffer'], look: ['striped'] },
    { color: COLORS, type: ['determinate', 'buffer'], look: ['stream'] },
  ],
  // Read by variables.mjs: the role is right and only the source of the opacity differs, each with its reason.
  acceptedVariables: Object.fromEntries(['fill of Track: tonal/<color>', 'fill of Track: tonal/default', 'fill of Buffer: tonal/<color>', 'fill of Buffer: tonal/default'].map(place => [place, TONAL_REASON])),
  tokenGroups: ['progress'],
  figmaOnlyVariables: {
    'text or icon of Stripes: progress/stripe': 'Vuetify draws the stripes as a gradient, which the script does not read; pixels.mjs compares them',
    ...Object.fromEntries(['<color>', 'default'].map(role => [`text or icon of Dots: schemes/${role}`, 'Vuetify draws the dots as a dotted border, Figma as a shape, both in this colour at .3'])),
  },
  notChecked: {
    '--reverse': 'mirrored bar: flip the instance',
    '--revealing': 'animation',
    '--no-transition': 'animation',
    '--absolute': 'position, no look',
    '--fixed': 'position, no look',
    '__content': 'the switch Text: 16 px in the centre of the bar, its values were measured in Chrome and in Figma',
    'prop:height': 'the height of the instance; 2, 8 and 16 were measured in Chrome and in Figma',
    'prop:active': 'hides the bar',
    ...Object.fromEntries(['clickable', 'max', 'reveal'].map(name => ['prop:' + name, 'position or behaviour, no look'])),
    ...Object.fromEntries(['chunkGap', 'chunkWidth', 'bgColor', 'bgOpacity', 'bufferColor', 'bufferOpacity', 'opacity', 'tile', 'reverse'].map(name => ['prop:' + name, 'not built: other looks of the bar'])),
    ...Object.fromEntries(['rounded', 'roundedBar', 'stopIndicator'].map(name => ['prop:' + name, 'the value of md3 is drawn'])),
  },
  figma: [
    {
      name: 'Progress / Linear',
      nodeId: '6586:46855',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15781:272' },
      matrix: 0,
      variants: FLAT,
      axes: AXES,
      // Bar, track and stop dot have no text and no surface of their own: pixels.mjs checks them.
      only: ['width', 'height'],
    },
    // Both switches are off by default, so Stripes is compared on frames with instances.
    { name: 'Progress / Linear, Striped', variablesOf: '6586:46855', shownLayers: ['Stripes'], frames: { light: '15888:10090', dark: '15888:10380' }, matrix: 1, variants: FLAT, axes: VALUE_AXES, fixedAxes: { look: 'striped' }, only: ['width', 'height'] },
    // The dots move in Vuetify and Chrome fits their spacing to the width, so only their variables are compared.
    { name: 'Progress / Linear, Stream', variablesOf: '6586:46855', shownLayers: ['Dots'], matrix: 2, variants: FLAT, axes: VALUE_AXES, fixedAxes: { look: 'stream' }, only: ['width', 'height'], pixels: false },
  ],
}
