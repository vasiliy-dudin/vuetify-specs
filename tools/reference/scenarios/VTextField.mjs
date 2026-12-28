// The names of Vuetify densities and the values of the kit.
const DENSITIES = { default: 'default', comfortable: 'Comfortable', compact: 'Compact' }
const VARIANTS = {
  Outlined: 'outlined',
  Filled: 'filled',
  Underlined: 'underlined',
  Solo: 'solo',
  'Solo Filled': 'solo-filled',
  'Solo Inverted': 'solo-inverted',
  Plain: 'plain',
}
const STATES = { Default: 'default', Hover: 'hover', Focus: 'focus', Disabled: 'disabled', Error: 'error', 'Error Focus': 'error-focus' }
const VALUES = { False: 'empty', True: 'value' }
const SET_ID = '14421:45272'
// The text of an input is no text node for the scripts: pixels.mjs checks its place and look.
const PROPERTIES = ['width', 'height', 'opacity']
const FIELD_AXES = {
  Variant: { axis: 'variant', values: VARIANTS },
  Density: { axis: 'density', values: Object.fromEntries(Object.entries(DENSITIES).map(([name, value]) => [value, name])) },
  State: { axis: 'state', values: STATES },
  'Has Value': { axis: 'value', values: VALUES },
}
const FIELD_MATRIX = { variant: Object.values(VARIANTS), density: Object.keys(DENSITIES), state: Object.values(STATES) }

export default {
  component: 'VTextField',
  slotText: '',
  // The field of the kit is 220 px wide, plus 16 px of padding on both sides of a case.
  caseWidth: 252,
  // Vuetify reacts to the hover of the field inside the input.
  stateSelector: '.v-field',
  textSelector: '.v-field__input',
  parts: {
    prepend: '.v-field__prepend-inner .v-icon',
    clear: '.v-field__clearable .v-icon',
    append: '.v-field__append-inner .v-icon',
  },
  defaults: { variant: 'outlined', density: 'default', value: 'empty', content: 'bare', state: 'default' },
  virtualAxes: {
    value: { empty: { label: 'Label' }, value: { label: 'Label', modelValue: 'Value' } },
    content: {
      bare: {},
      // Without persistentClear Vuetify shows the cross only on hover and focus.
      icons: { prependInnerIcon: 'mdi-account', appendInnerIcon: 'mdi-check', clearable: true, persistentClear: true },
      placeholder: { placeholder: 'Placeholder', persistentPlaceholder: true },
    },
  },
  states: {
    default: { props: { hideDetails: true } },
    hover: { props: { hideDetails: true }, pseudo: ['hover'] },
    focus: { props: { hideDetails: true, focused: true } },
    disabled: { props: { hideDetails: true, disabled: true } },
    error: { props: { error: true, errorMessages: ['Error text'] } },
    'error-focus': { props: { error: true, focused: true, errorMessages: ['Error text'] } },
  },
  // Read by variables.mjs: the token groups of this component besides the common ones.
  tokenGroups: ['input'],
  figmaOnlyVariables: {
    'fill of Label on border: schemes/surface': 'the strip that interrupts the border under the label; Vuetify leaves a gap in the border instead',
  },
  notChecked: {
    ':focus': 'removes the outline of the browser',
    ':active': 'removes the outline of the browser',
    ':invalid': 'removes the shadow of the browser',
    '--prefixed': 'see prop:prefix',
    '--suffixed': 'see prop:suffix',
    '__prefix': 'see prop:prefix',
    '__suffix': 'see prop:suffix',
    '--vertical': 'VTextField takes over no direction from VInput',
    'v-input__prepend': 'see prop:prependIcon',
    'v-input__append': 'see prop:appendIcon',
    '__details': 'the messages under the field are the component InputDetails, checked with it',
    '--hide-spin-buttons': 'the arrows of a number field, drawn by the browser',
    '--single-line': 'see prop:singleLine',
    '--no-label': 'Show label off in the kit; the place of the text is checked by hand',
    '.v-field .v-chip': 'chips stand in VSelect and VAutocomplete',
    '--flat': 'see prop:flat',
    'rounded': 'see prop:rounded',
    'input input': 'letter spacing of the text, checked by hand',
    '--glow': 'see prop:glow',
    '--disabled .v-field__clearable': 'a disabled field shows no cross',
    '.v-field__clearable': 'on touch screens the cross is always visible, as persistentClear draws it',
    '--reverse': 'see prop:reverse',
    '--has-background': 'see prop:bgColor',
    '--loading': 'see prop:loading',
    'state:hover+error': 'not built: filled and solo-filled get an overlay of 8 % in place of 4 %, other variants look like error',
    'state:disabled+error': 'not built: looks like disabled with a darker label and line, never red',
    'prop:prefix': 'not built: text before the value',
    'prop:suffix': 'not built: text after the value',
    'prop:counter': 'not built: number of characters under the field',
    'prop:persistentCounter': 'see prop:counter',
    'prop:prependIcon': 'not built: icon outside the field, on the left',
    'prop:appendIcon': 'not built: icon outside the field, on the right',
    'prop:loading': 'not built: progress line at the bottom of the field',
    'prop:singleLine': 'not built: the label disappears instead of moving up',
    'prop:rounded': 'not built: other radius',
    'prop:tile': 'not built: no radius',
    'prop:reverse': 'not built: text and line mirrored',
    'prop:flat': 'not built: solo without a shadow',
    'prop:color': 'not built: colour of label and line in focus; without it both have the colour of the text',
    'prop:baseColor': 'not built: colour of label and line without focus',
    'prop:bgColor': 'not built: other background',
    'prop:iconColor': 'not built: other colour of the icons',
    'prop:glow': 'not built: icons without transparency in focus',
    'prop:hideDetails=auto': 'looks like one of the two drawn values',
    'prop:readonly': 'looks like default',
    'prop:hint': 'Details and Helper text in the kit, checked with InputDetails',
    'prop:messages': 'Details and Helper text in the kit, checked with InputDetails',
    'prop:persistentHint': 'Details and Helper text in the kit, checked with InputDetails',
    'prop:detailsActive': 'behaviour of the messages',
    'prop:indentDetails': 'place of the messages, checked with InputDetails',
    'prop:active': 'looks like a field with a value, or in focus',
    'prop:dirty': 'looks like a field with a value',
    'prop:clearIcon': 'another icon of the same size',
    'prop:centerAffix': 'place of the icons outside the field',
    'prop:hideSpinButtons': 'the arrows of a number field, drawn by the browser',
    'prop:type': 'the browser draws the difference',
  },
  matrices: [
    { ...FIELD_MATRIX, value: Object.values(VALUES) },
    { ...FIELD_MATRIX, value: ['value'], content: ['icons'] },
    { ...FIELD_MATRIX, value: ['empty'], content: ['placeholder'] },
  ],
  figma: [
    {
      name: 'TextField',
      nodeId: SET_ID,
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15789:11863' },
      matrix: 0,
      axes: FIELD_AXES,
      only: PROPERTIES,
    },
    // Icons and Clear are off by default: a frame of instances shows them, and the colours are read from the hidden layers of the set.
    {
      name: 'TextField, icons and Clear',
      nodeId: '15820:1043',
      variablesOf: SET_ID,
      shownLayers: ['← Icon', 'Clear', 'Icon →'],
      variants: { 'Has Value': 'True' },
      matrix: 1,
      parts: { prepend: '← Icon', clear: 'Clear icon', append: 'Icon →' },
      axes: FIELD_AXES,
      fixedAxes: { content: 'icons' },
      only: PROPERTIES,
    },
    { name: 'TextField, placeholder', matrix: 2, axes: FIELD_AXES, fixedAxes: { content: 'placeholder' }, variablesOf: SET_ID, shownLayers: ['Placeholder'], variants: { 'Has Value': 'False' } },
  ],
}
