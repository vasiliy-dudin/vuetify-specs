import { BUTTON_COLORS, DENSITIES, NO_COLOR } from './VBtn.mjs'

const VALUES = { Unchecked: 'off', Checked: 'on', Indeterminate: 'mixed' }
const FIGMA_STATES = { Default: 'default', Hover: 'hover', Focus: 'focus', Disabled: 'disabled', Error: 'error', 'Error Hover': 'error-hover', 'Error Focus': 'error-focus' }
// Vuetify sets this class itself, but only on a real focus from the keyboard.
const FOCUS_CLASS = { class: 'v-selection-control--focus-visible' }
const ERROR = { error: true }
const capitalize = value => value[0].toUpperCase() + value.slice(1)
const capitalized = values => Object.fromEntries(values.map(value => [capitalize(value), value]))

export const CHECKBOX_AXES = {
  Value: { axis: 'value', values: VALUES },
  State: { axis: 'state', values: FIGMA_STATES },
  Color: { axis: 'color', values: capitalized(BUTTON_COLORS) },
  Density: { axis: 'density', values: capitalized(DENSITIES) },
}
export const CHECKBOX_MATRIX = { value: Object.values(VALUES), state: Object.values(FIGMA_STATES), color: BUTTON_COLORS, density: DENSITIES }

/** What the scenarios of Checkbox and Checkbox Icon share. */
export const CHECKBOX_BASE = {
  component: 'VCheckbox',
  slotText: '',
  caseWidth: 150,
  // The kit draws the height that a checkbox has in VCheckboxGroup, the same as VCheckboxBtn and VRadio. Alone VCheckbox is 56, 48 or 40 px high.
  caseClass: 'v-checkbox-group',
  rootSelector: '.v-selection-control',
  // Vuetify reacts to the hover of the circle, not of the label.
  stateSelector: '.v-selection-control__input',
  defaults: { value: 'on', color: 'primary', density: 'default', content: 'label', state: 'default' },
  props: { hideDetails: true },
  virtualAxes: {
    color: NO_COLOR,
    value: { off: { modelValue: false }, on: { modelValue: true }, mixed: { modelValue: false, indeterminate: true } },
    content: { none: {}, label: { label: 'Label' }, description: { label: 'Label', description: 'Description' } },
  },
  states: {
    default: {},
    hover: { pseudo: ['hover'] },
    focus: { props: FOCUS_CLASS },
    disabled: { props: { disabled: true } },
    error: { props: ERROR },
    'error-hover': { props: ERROR, pseudo: ['hover'] },
    'error-focus': { props: { ...ERROR, ...FOCUS_CLASS } },
  },
}

export const TEXT_PROPERTIES = ['width', 'height', 'textLeft', 'textCenterY', 'textVisible', 'textColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']
const PARTS = { circle: 'Checkbox Icon', icon: 'Icon' }

export const NOT_CHECKED = {
  '__details--hidden': 'the checkbox without a message: Details off in the kit',
  '__details > .v-icon': 'an icon in the slot of the message',
  '--vertical': 'VCheckbox takes over no direction from VInput',
  'v-input__prepend': 'see prop:prependIcon',
  'v-input__append': 'see prop:appendIcon',
  '--hide-spin-buttons': 'the arrows of a number field, drawn by the browser',
  '.v-field': 'only for a text field',
  '--inline': 'the width of a checkbox in a row, set by auto layout of the parent',
  'state:focus+disabled': 'a disabled checkbox takes no focus',
  'state:disabled+error-focus': 'a disabled checkbox takes no focus; disabled with an error looks like disabled',
  'prop:hint': 'the text of the message in the kit',
  'prop:persistentHint': 'see prop:hint',
  'prop:detailsActive': 'behaviour of the messages',
  'prop:indentDetails': 'the default of the blueprint is drawn',
  'prop:hideDetails=auto': 'looks like one of the two drawn values',
  'prop:prependIcon': 'not built: icon outside the checkbox, on the left',
  'prop:appendIcon': 'not built: icon outside the checkbox, on the right',
  'prop:centerAffix': 'place of the outer icons',
  'prop:baseColor': 'not built: colour of the box without a check mark',
  'prop:iconColor': 'see prop:prependIcon',
  'prop:falseIcon': 'the icon is replaced on the instance',
  'prop:trueIcon': 'the icon is replaced on the instance',
  'prop:indeterminateIcon': 'the icon is replaced on the instance',
  'prop:readonly': 'looks like default, measured in Chrome',
  'prop:focused': 'does not change the look; the circle comes from the class of the focus state',
  ...Object.fromEntries(['multiple', 'valueComparator', 'defaultsTarget', 'falseValue', 'trueValue'].map(name => ['prop:' + name, 'behaviour, not look'])),
  'prop:type': 'checkbox is the only type of this component',
}
const DESCRIPTION_MATRIX = { value: Object.values(VALUES), density: DENSITIES, state: ['default', 'disabled', 'error'], content: ['description'] }
const DESCRIPTION = { matrix: 1, parts: { ...PARTS, description: 'Text' }, axes: CHECKBOX_AXES, fixedAxes: { content: 'description' }, only: TEXT_PROPERTIES }

export default {
  ...CHECKBOX_BASE,
  textSelector: '.v-label',
  parts: { circle: '.v-selection-control__input', icon: '.v-selection-control__input > .v-icon', description: '.v-selection-control__description' },
  // Read by variables.mjs: the token groups of this component besides the common ones.
  tokenGroups: ['input'],
  figmaOnlyVariables: Object.fromEntries(['default', '<color>'].flatMap(role => ['hover', 'focus'].map(state =>
    [`fill of Checkbox Icon: states/${role}/${state}`, 'the circle of the state is the fill of the component, so it needs no layer State']))),
  notChecked: NOT_CHECKED,
  matrices: [CHECKBOX_MATRIX, DESCRIPTION_MATRIX],
  figma: [
    // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
    { name: 'Checkbox', nodeId: '15363:1438', frames: { dark: '15884:5406' }, matrix: 0, parts: PARTS, axes: CHECKBOX_AXES, only: TEXT_PROPERTIES },
    // The description is hidden by default, so it is measured on frames of instances that show it: compare.mjs VCheckbox 15884:9439.
    { ...DESCRIPTION, name: 'Checkbox / description, Light, for pixels.mjs', variablesOf: '15363:1438', shownLayers: ['Description'], frames: { light: '15884:9439', dark: '15884:9656' } },
  ],
}
