import { DENSITIES } from './VBtn.mjs'
import { CHECKBOX_AXES, CHECKBOX_BASE, NOT_CHECKED, TEXT_PROPERTIES } from './VCheckbox.mjs'

const ERROR_TEXT = ['Error text']

/** VCheckbox with a message under it. The message lies outside .v-selection-control, so the whole component is measured. */
export default {
  ...CHECKBOX_BASE,
  rootSelector: undefined,
  stateSelector: undefined,
  textSelector: '.v-label',
  parts: { circle: '.v-selection-control__input', icon: '.v-selection-control__input > .v-icon' },
  tokenGroups: ['input'],
  props: { messages: ['Helper text'] },
  states: {
    default: {},
    disabled: { props: { disabled: true } },
    error: { props: { error: true, messages: ERROR_TEXT } },
    'error-message': { props: { errorMessages: ERROR_TEXT } },
  },
  notChecked: NOT_CHECKED,
  matrices: [
    { value: ['off', 'on', 'mixed'], density: DENSITIES, state: ['default', 'disabled', 'error'] },
    // In the kit a value of InputDetails on the instance, so no variant and no Figma target.
    { density: DENSITIES, state: ['error-message'] },
  ],
  // The box of InputDetails begins higher than in Vuetify: its padding makes up for the negative gap of Checkbox. Its text is in the right place.
  figma: [{
    name: 'Checkbox / message, Light, for pixels.mjs',
    matrix: 0,
    axes: CHECKBOX_AXES,
    parts: { circle: 'Checkbox Icon', icon: 'Icon' },
    only: TEXT_PROPERTIES,
    variablesOf: '15363:1438',
    shownLayers: ['InputDetails'],
    frames: { light: '15923:36116', dark: '15923:36711' },
  }],
}
