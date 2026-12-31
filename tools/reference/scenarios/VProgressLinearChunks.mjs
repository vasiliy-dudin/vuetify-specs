import { COLORS } from './VProgressCircular.mjs'
import { FIGMA_COLORS, TONAL_REASON } from './VProgressLinear.mjs'

export default {
  component: 'VProgressLinear',
  slotText: '',
  caseWidth: 232,
  textSelector: '.v-progress-linear__content',
  parts: {},
  // md3 sets variant="split", which switches the parts off.
  props: { variant: null, chunkCount: 5, modelValue: 50 },
  defaults: { color: 'none', state: 'default' },
  virtualAxes: { color: { none: {} } },
  states: { default: {} },
  matrices: [{ color: COLORS }],
  acceptedVariables: Object.fromEntries([1, 2, 3, 4, 5].flatMap(part => ['<color>', 'default'].map(role => [`fill of Part ${part}: tonal/${role}`, TONAL_REASON]))),
  notChecked: {},
  figma: [
    {
      name: 'Progress / Linear Chunks',
      nodeId: '15888:10081',
      frames: { dark: '15888:10670' },
      matrix: 0,
      axes: { Color: { axis: 'color', values: FIGMA_COLORS } },
      only: ['width', 'height'],
    },
  ],
}
