const LENGTH = 220
// A double line needs 3 px: at the default 1 px Chrome draws it as a solid one.
export const VARIANTS = { solid: {}, dashed: { variant: 'dashed' }, dotted: { variant: 'dotted' }, double: { variant: 'double', thickness: 3 } }
const FLAGS = { False: false, True: true }
export const FIGMA_AXES = {
  Orientation: { axis: 'vertical', values: { Horizontal: false, Vertical: true } },
  Variant: { axis: 'variant', values: { Solid: 'solid', Dashed: 'dashed', Dotted: 'dotted', Double: 'double' } },
  Inset: { axis: 'inset', values: FLAGS },
}
export const SET_ID = '14121:80521'
export const MATRIX = { vertical: [false, true], variant: Object.keys(VARIANTS), inset: [false, true] }
// The box of Vuetify is the line alone and the variant of the kit holds the indent too, so Inset=True is compared only with content, where Vuetify has a wrapper.
const variants = { Inset: 'False' }
const axes = { ...FIGMA_AXES, Inset: { axis: 'inset', values: { False: false } } }

export default {
  component: 'VDivider',
  slotText: '',
  // The line is 220 px long, plus 16 px of padding on both sides of a case.
  caseWidth: LENGTH + 32,
  textSelector: '.v-divider__content',
  parts: {},
  defaults: { vertical: false, variant: 'solid', inset: false, gradient: false, state: 'default' },
  virtualAxes: { variant: VARIANTS, vertical: { false: {}, true: { vertical: true, style: `height: ${LENGTH}px` } } },
  states: { default: {} },
  matrices: [MATRIX, { ...MATRIX, gradient: [true] }],
  notChecked: {
    'prop:length': 'the width or height of the instance',
    'prop:color': 'the stroke of Line and Line 2 of the instance',
    'prop:opacity': 'the stroke of Line and Line 2 of the instance',
    'prop:contentOffset': 'the gap of the instance; its second value moves the content across the line',
  },
  figma: [
    {
      name: 'Divider',
      nodeId: SET_ID,
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15953:27482' },
      matrix: 0,
      variants,
      axes,
      only: ['width', 'height'],
    },
    // The switch is off by default, so only its variables are compared. The look was compared once, on frames of instances that were deleted, see file 07 of the docs.
    { name: 'Divider, Gradient', variablesOf: SET_ID, matrix: 1, variants, axes, fixedAxes: { gradient: true }, only: ['width', 'height'], pixels: false },
  ],
}
