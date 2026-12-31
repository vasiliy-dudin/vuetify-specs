export default {
  component: 'VLabel',
  slotText: 'Label',
  textSelector: ':scope',
  parts: {},
  defaults: { state: 'default' },
  // VLabel has no states of its own: a field, a checkbox or a group gives them, and these components draw them in the kit.
  states: { default: {} },
  matrices: [{ state: ['default'] }],
  tokenGroups: ['input'],
  figma: [
    {
      name: 'Label',
      nodeId: '6626:50991',
      matrix: 0,
      fixedAxes: { state: 'default' },
      pixels: false,
    },
  ],
  notChecked: {
    'prop:text': 'same as the text in the slot',
    '.v-field-label': 'the label inside a field, drawn by the scenarios VTextField and VTextarea',
  },
}
