import { COLORS } from './VProgressCircular.mjs'
import { FIGMA_COLORS, FIGMA_TYPES, TYPES } from './VProgressLinear.mjs'

export default {
  component: 'VProgressLinear',
  slotText: '',
  caseWidth: 232,
  textSelector: '.v-progress-linear__content',
  parts: {},
  // The wave moves by a script, so it is drawn at rest.
  reducedMotion: true,
  defaults: { type: 'determinate', color: 'none', shape: 'wavy', state: 'default' },
  virtualAxes: { color: { none: {} }, type: TYPES },
  states: { default: {} },
  matrices: [{ color: COLORS, type: Object.keys(TYPES) }],
  figmaOnlyVariables: Object.fromEntries(['fill of Track: tonal', 'fill of Buffer: tonal', 'fill of Stop: schemes'].flatMap(place => ['<color>', 'default'].map(role =>
    [`${place}/${role}`, 'Vuetify draws this part as an SVG shape, Figma as a layer with a fill; pixels.mjs compares the colour']))),
  // Known difference: the wave of the kit is cut straight at its right end, because its length is set by the crop. pixels.mjs reports it.
  notChecked: {},
  figma: [
    {
      name: 'Progress / Linear, Wavy',
      nodeId: '6586:46855',
      frames: { dark: '15781:272' },
      matrix: 0,
      variants: { Shape: 'Wavy' },
      axes: { Color: { axis: 'color', values: FIGMA_COLORS }, Type: { axis: 'type', values: FIGMA_TYPES }, Shape: { axis: 'shape', values: { Wavy: 'wavy' } } },
      only: ['width', 'height'],
    },
  ],
}
