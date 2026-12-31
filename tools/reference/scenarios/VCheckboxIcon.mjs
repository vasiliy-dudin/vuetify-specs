import { CHECKBOX_AXES, CHECKBOX_BASE, CHECKBOX_MATRIX } from './VCheckbox.mjs'

// The circle is the fill of the component, so its colour and that of the icon are compared here and not in the scenario of Checkbox.
export default {
  ...CHECKBOX_BASE,
  caseWidth: 100,
  textSelector: '.v-selection-control__input > .v-icon',
  parts: { icon: '.v-selection-control__input > .v-icon' },
  defaults: { ...CHECKBOX_BASE.defaults, content: 'none' },
  matrices: [CHECKBOX_MATRIX],
  figma: [
    // Its pixels and variables are checked in Checkbox, which holds every variant of it.
    { name: 'Checkbox Icon', nodeId: '15367:1348', matrix: 0, parts: { icon: 'Icon' }, axes: CHECKBOX_AXES, only: ['width', 'height', 'fill', 'textVisible', 'textColor'], pixels: false },
  ],
}
