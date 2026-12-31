import { FIGMA_AXES, MATRIX, VARIANTS } from './VDivider.mjs'
import content from './VDividerContent.mjs'

// 220 px of the kit minus 24 px of text and 4 px above and below it, for two lines.
const LINE_LENGTH = 94
const matrix = { ...MATRIX, vertical: [true], inset: [false] }
// Vuetify ignores inset of a vertical divider with content, so only Inset=False is compared.
const variants = { Orientation: 'Vertical', Inset: 'False' }
const axes = { Orientation: { axis: 'vertical', values: { Vertical: true } }, Variant: FIGMA_AXES.Variant, Inset: { axis: 'inset', values: { False: false } } }

export default {
  ...content,
  // A row gives the wrapper the width of the text, as the kit does.
  caseClass: undefined,
  virtualAxes: { variant: VARIANTS, vertical: { true: { vertical: true, style: `min-height: ${LINE_LENGTH}px` } } },
  defaults: { ...content.defaults, vertical: true },
  matrices: [matrix, { ...matrix, gradient: [true] }],
  figma: content.figma.map(target => ({ ...target, variants, axes })),
}
