import { RADIO_AXES, RADIO_BASE, RADIO_MATRIX } from './VRadio.mjs'

const SIZE_PROPERTIES = ['width', 'height', 'textVisible']
// The fill is sampled 4 px from the left edge, where the ring of Compact begins, so its colours are compared only by the pixels of Radio.
const PROPERTIES = { Default: [...SIZE_PROPERTIES, 'fill', 'textColor'], Comfortable: [...SIZE_PROPERTIES, 'fill', 'textColor'], Compact: SIZE_PROPERTIES }
const DENSITIES = Object.keys(PROPERTIES)

// The circle is the fill of the component, so its colour and that of the icon are compared here and not in the scenario of Radio.
export default {
  ...RADIO_BASE,
  caseWidth: 100,
  textSelector: '.v-selection-control__input > .v-icon',
  parts: { icon: '.v-selection-control__input > .v-icon' },
  defaults: { ...RADIO_BASE.defaults, content: 'none' },
  matrices: DENSITIES.map(density => ({ ...RADIO_MATRIX, density: [density.toLowerCase()] })),
  // Its pixels and variables are checked in Radio, which holds every variant of it.
  figma: DENSITIES.map((density, matrix) => ({
    name: `Radio Icon, ${density}`,
    nodeId: '15450:2363',
    matrix,
    variants: { Density: density },
    parts: { icon: 'Icon' },
    axes: RADIO_AXES,
    only: PROPERTIES[density],
    pixels: false,
  })),
}
