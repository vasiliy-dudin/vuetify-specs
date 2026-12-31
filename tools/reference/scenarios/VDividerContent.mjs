import divider, { FIGMA_AXES, MATRIX, SET_ID } from './VDivider.mjs'

// The kit is 1 px taller with content than Vuetify, so its height and the centre of the text are not compared.
const TEXT_PROPERTIES = ['width', 'textVisible', 'textLeft', 'textColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']
const target = { variablesOf: SET_ID, variants: { Orientation: 'Horizontal' }, axes: FIGMA_AXES, only: TEXT_PROPERTIES, shownLayers: ['Slot content', 'Line 2'], pixels: false }

// Divider with the switch Slot on. Without frames of instances only its variables are compared; the look was compared once, see file 07 of the docs. The vertical one is in VDividerContentVertical: it needs a parent of another kind.
export default {
  ...divider,
  slotText: 'Text',
  // In a row the wrapper would have the width of the text, in a column it has the width of the case.
  caseClass: 'flex-column',
  rootSelector: '.v-divider__wrapper',
  matrices: [{ ...MATRIX, vertical: [false] }, { ...MATRIX, vertical: [false], gradient: [true] }],
  figma: [
    { ...target, name: 'Divider, Slot', matrix: 0 },
    { ...target, name: 'Divider, Slot and Gradient', matrix: 1, fixedAxes: { gradient: true } },
  ],
}
