import { CHECKBOX_AXES, CHECKBOX_BASE, CHECKBOX_MATRIX } from './VCheckbox.mjs'

const VALUES = { False: 'off', True: 'on' }

// VRadio and VCheckbox are both drawn by VSelectionControl, so only the values and the icons differ.
export const RADIO_AXES = { ...CHECKBOX_AXES, Value: { axis: 'value', values: VALUES } }
export const RADIO_MATRIX = { ...CHECKBOX_MATRIX, value: Object.values(VALUES) }

/** What the scenarios of Radio and Radio Icon share. */
export const RADIO_BASE = {
  component: 'VRadio',
  slotText: '',
  caseWidth: CHECKBOX_BASE.caseWidth,
  // Vuetify reacts to the hover of the circle, not of the label.
  stateSelector: CHECKBOX_BASE.stateSelector,
  defaults: CHECKBOX_BASE.defaults,
  // A radio fills the row it stands in; the kit draws it as wide as its content.
  props: { style: 'flex: none' },
  virtualAxes: { ...CHECKBOX_BASE.virtualAxes, value: { off: { modelValue: false, value: 1 }, on: { modelValue: 1, value: 1 } } },
  states: CHECKBOX_BASE.states,
}

const TEXT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'textVisible', 'textColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']
const PARTS = { circle: 'Radio Icon', icon: 'Icon' }

const NOT_CHECKED = {
  '--inline': 'the width of a radio in a row, set by auto layout of the parent',
  '--indeterminate': 'VRadio takes over no indeterminate from VSelectionControl',
  'state:focus+disabled': 'a disabled radio takes no focus',
  'state:disabled+error-focus': 'a disabled radio takes no focus; disabled with an error looks like disabled',
  'prop:inline': 'see the rule above',
  'prop:baseColor': 'not built: colour of the ring that is not chosen',
  'prop:falseIcon': 'the icon is replaced on the instance',
  'prop:trueIcon': 'the icon is replaced on the instance',
  'prop:readonly': 'looks like default, measured in Chrome',
  ...Object.fromEntries(['multiple', 'valueComparator', 'defaultsTarget', 'falseValue', 'trueValue'].map(name => ['prop:' + name, 'behaviour, not look'])),
  'prop:type': 'radio is the only type of this component',
}

export default {
  ...RADIO_BASE,
  textSelector: '.v-label',
  parts: { circle: '.v-selection-control__input', icon: '.v-selection-control__input > .v-icon', description: '.v-selection-control__description' },
  tokenGroups: ['input'],
  figmaOnlyVariables: Object.fromEntries(['default', '<color>'].flatMap(role => ['hover', 'focus'].map(state =>
    [`fill of Radio Icon: states/${role}/${state}`, 'the circle of the state is the fill of the component, so it needs no layer State']))),
  notChecked: NOT_CHECKED,
  matrices: [
    RADIO_MATRIX,
    { value: Object.values(VALUES), density: CHECKBOX_MATRIX.density, state: ['default', 'disabled', 'error'], content: ['description'] },
  ],
  figma: [
    // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
    { name: 'Radio', nodeId: '15450:3246', frames: { dark: '15888:7014' }, matrix: 0, parts: PARTS, axes: RADIO_AXES, only: TEXT_PROPERTIES },
    // The description is hidden by default, so it is measured on frames of instances that show it: compare.mjs VRadio 15888:9703.
    {
      name: 'Radio / description, Light, for pixels.mjs',
      variablesOf: '15450:3246',
      shownLayers: ['Description'],
      frames: { light: '15888:9703', dark: '15888:9848' },
      matrix: 1,
      parts: { ...PARTS, description: 'Text' },
      axes: RADIO_AXES,
      fixedAxes: { content: 'description' },
      only: TEXT_PROPERTIES,
    },
  ],
}
