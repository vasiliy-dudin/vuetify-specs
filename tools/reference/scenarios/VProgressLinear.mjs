import { COLORS } from './VProgressCircular.mjs'

// Values of the kit: a bar of 25 %, a buffer of 60 %, and the frame of the endless animation at 600 ms, where the engine freezes it.
const TYPES = { determinate: { modelValue: 25 }, buffer: { modelValue: 25, bufferValue: 60 }, indeterminate: { indeterminate: true } }
const FIGMA_COLORS = Object.fromEntries(COLORS.map(color => [color[0].toUpperCase() + color.slice(1), color]))
const FIGMA_TYPES = Object.fromEntries(Object.keys(TYPES).map(type => [type[0].toUpperCase() + type.slice(1), type]))

export default {
  component: 'VProgressLinear',
  slotText: '',
  // The bar is 200 px wide, plus 16 px of padding on both sides of a case.
  caseWidth: 232,
  textSelector: '.v-progress-linear__content',
  parts: {},
  defaults: { type: 'determinate', color: 'none', state: 'default' },
  virtualAxes: { color: { none: {} }, type: TYPES },
  states: { default: {} },
  matrices: [{ color: COLORS, type: Object.keys(TYPES) }],
  // Read by variables.mjs: the role is right and only the source of the opacity differs, each with its reason.
  acceptedVariables: Object.fromEntries(['fill of Track: tonal/<color>', 'fill of Track: tonal/default', 'fill of Buffer: tonal/<color>', 'fill of Buffer: tonal/default'].map(place => [place, 'the colour at .12, a number in the CSS of VProgressLinear; tonal/* has the same value'])),
  notChecked: {
    '__wavy': 'shape="wavy" is not built: not the default of md3, not used in OSA',
    '__track': 'shape="wavy"',
    '__wave': 'shape="wavy"',
    '__stream': 'stream is an animated dotted line; not used in OSA',
    '--reverse': 'mirrored bar: flip the instance',
    '--striped': 'not used in OSA',
    '--revealing': 'animation',
    '--no-transition': 'animation',
    '--absolute': 'position, no look',
    '--fixed': 'position, no look',
    '__content': 'the slot is the text over the bar; the kit has the switch Label instead, waits for a decision of the user',
    'prop:height': 'the height of the instance; 2, 8 and 16 were measured in Chrome and in Figma',
    'prop:active': 'hides the bar',
    ...Object.fromEntries(['absolute', 'location', 'clickable', 'max', 'transition', 'reveal'].map(name => ['prop:' + name, 'position or behaviour, no look'])),
    ...Object.fromEntries(['chunkCount', 'chunkGap', 'chunkWidth', 'bgColor', 'bgOpacity', 'bufferColor', 'bufferOpacity', 'opacity', 'tile', 'reverse', 'shape', 'stream', 'striped'].map(name => ['prop:' + name, 'not used in OSA'])),
    ...Object.fromEntries(['rounded', 'roundedBar', 'stopIndicator', 'variant'].map(name => ['prop:' + name, 'the value of md3 is drawn'])),
  },
  figma: [
    {
      name: 'Progress / Linear',
      nodeId: '6586:46855',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15781:272' },
      matrix: 0,
      axes: { Color: { axis: 'color', values: FIGMA_COLORS }, Type: { axis: 'type', values: FIGMA_TYPES } },
      // Bar, track and stop dot have no text and no surface of their own: pixels.mjs checks them.
      only: ['width', 'height'],
    },
  ],
}
