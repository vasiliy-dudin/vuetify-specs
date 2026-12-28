// The names of Vuetify densities and the values of the kit.
const DENSITIES = { default: 'Medium', comfortable: 'Comfortable', compact: 'Compact' }
const VARIANTS = { Outlined: 'outlined', Filled: 'filled', Underlined: 'underlined' }
const STATES = { Default: 'default', Hover: 'hover', Focus: 'focus', Disabled: 'disabled', Error: 'error' }
const VALUES = { False: 'empty', True: 'value' }
// The text of an input is no text node for the scripts: pixels.mjs checks its place and look.
const PROPERTIES = ['width', 'height', 'opacity']

export default {
  component: 'VTextField',
  slotText: '',
  // The field of the kit is 220 px wide, plus 16 px of padding on both sides of a case.
  caseWidth: 252,
  // Vuetify reacts to the hover of the field inside the input.
  stateSelector: '.v-field',
  textSelector: '.v-field__input',
  parts: {},
  defaults: { variant: 'outlined', density: 'default', value: 'empty', state: 'default' },
  virtualAxes: { value: { empty: { label: 'Label' }, value: { label: 'Label', modelValue: 'Value' } } },
  states: {
    default: { props: { hideDetails: true } },
    hover: { props: { hideDetails: true }, pseudo: ['hover'] },
    focus: { props: { hideDetails: true, focused: true } },
    disabled: { props: { hideDetails: true, disabled: true } },
    error: { props: { error: true, errorMessages: ['Error text'] } },
  },
  // Read by variables.mjs: the token groups of this component besides the common ones.
  tokenGroups: ['input'],
  notChecked: {
    ':focus': 'removes the outline of the browser',
    ':active': 'removes the outline of the browser',
    ':invalid': 'removes the shadow of the browser',
    '--prefixed': 'prefix and suffix are not built: not used in OSA',
    '--suffixed': 'prefix and suffix are not built: not used in OSA',
    '__prefix': 'not used in OSA',
    '__suffix': 'not used in OSA',
  },
  matrices: [{ variant: Object.values(VARIANTS), density: Object.keys(DENSITIES), state: Object.values(STATES), value: Object.values(VALUES) }],
  figma: [
    {
      name: 'TextField',
      nodeId: '14421:45272',
      // REST renders a node in its own mode only, so Dark is read from a frame of instances in Dark mode next to the set.
      frames: { dark: '15789:11863' },
      matrix: 0,
      axes: {
        Variant: { axis: 'variant', values: VARIANTS },
        Density: { axis: 'density', values: Object.fromEntries(Object.entries(DENSITIES).map(([name, value]) => [value, name])) },
        State: { axis: 'state', values: STATES },
        'Has Value': { axis: 'value', values: VALUES },
      },
      only: PROPERTIES,
    },
  ],
}
