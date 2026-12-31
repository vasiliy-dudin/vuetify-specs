import { BUTTON_COLORS, DENSITIES, NO_COLOR } from './VBtn.mjs'

const capitalize = value => value[0].toUpperCase() + value.slice(1)
const capitalized = values => Object.fromEntries(values.map(value => [capitalize(value), value]))
const FIGMA_STATES = { Default: 'default', Disabled: 'disabled', Error: 'error', 'Error Message': 'error-message' }
const DIRECTIONS = { Vertical: false, Inline: true }

const GROUP_AXES = {
  State: { axis: 'state', values: FIGMA_STATES },
  Direction: { axis: 'inline', values: DIRECTIONS },
  Color: { axis: 'color', values: capitalized(BUTTON_COLORS) },
  Density: { axis: 'density', values: capitalized(DENSITIES) },
}
// The label in Figma is one layer with a paragraph indent and a minimum height, so the place of its text is not the place of its box: pixels.mjs checks it.
const TEXT_PROPERTIES = ['width', 'height', 'textVisible', 'textColor', 'fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'lineHeight']

/** Describes a group of three items, the first one chosen: VCheckboxGroup and VRadioGroup differ only in the item and in the indent of the message. */
export function createGroupScenario ({ component, item, modelValue, figmaTarget, notChecked }) {
  return {
    component,
    slotText: '',
    // Wide enough for a row of three items.
    caseWidth: 320,
    children: [1, 2, 3].map(value => ({ component: item, props: { value, label: 'Label' } })),
    textSelector: '.v-input__control > .v-label',
    parts: { items: '.v-selection-control-group', details: '.v-input__details', item: '.v-selection-control-group > :first-child' },
    tokenGroups: ['input'],
    defaults: { inline: false, color: 'primary', density: 'default', state: 'default' },
    // A group fills the row it stands in; the kit draws it as wide as its content.
    props: { label: 'Group label', modelValue, style: 'flex: none' },
    virtualAxes: { color: NO_COLOR },
    states: {
      default: { props: { messages: ['Helper text'] } },
      disabled: { props: { messages: ['Helper text'], disabled: true } },
      error: { props: { messages: ['Error text'], error: true } },
      'error-message': { props: { errorMessages: ['Error text'] } },
    },
    notChecked: {
      'prop:hint': 'the text of the message in the kit',
      'prop:persistentHint': 'see prop:hint',
      'prop:prependIcon': 'not built: icon outside the group, on the left',
      'prop:appendIcon': 'not built: icon outside the group, on the right',
      'v-input__prepend': 'see prop:prependIcon',
      'v-input__append': 'see prop:appendIcon',
      'prop:centerAffix': 'place of the outer icons',
      'prop:iconColor': 'see prop:prependIcon',
      'prop:baseColor': 'not built: colour of the items that are not chosen',
      'prop:hideDetails': 'Show details in the kit',
      'prop:indentDetails': 'the default of the blueprint is drawn',
      'prop:detailsActive': 'behaviour of the messages',
      'prop:falseIcon': 'the icon is replaced on the instance',
      'prop:trueIcon': 'the icon is replaced on the instance',
      'prop:readonly': 'looks like default, measured in Chrome',
      'prop:focused': 'does not change the look, measured in Chrome',
      'prop:valueComparator': 'behaviour, not look',
      '__details--hidden': 'the group without a message: Show details in the kit',
      '__details > .v-icon': 'an icon in the slot of the message',
      '--hide-spin-buttons': 'the arrows of a number field, drawn by the browser',
      '--vertical': 'the group takes over no direction from VInput',
      '.v-field': 'only for a text field',
      ...notChecked,
    },
    matrices: [{ inline: Object.values(DIRECTIONS), density: DENSITIES, color: BUTTON_COLORS, state: Object.values(FIGMA_STATES) }],
    figma: [{ matrix: 0, axes: GROUP_AXES, parts: { items: 'Items', details: 'InputDetails', item: 'Item 1' }, only: TEXT_PROPERTIES, ...figmaTarget }],
  }
}

export default createGroupScenario({
  component: 'VCheckboxGroup',
  item: 'v-checkbox',
  modelValue: [1],
  figmaTarget: { name: 'Checkbox Group', nodeId: '15904:16676', frames: { dark: '15904:31508' } },
  notChecked: { '--indent-details': 'set by the blueprint for other inputs, not for VCheckboxGroup', 'prop:multiple': 'behaviour, not look' },
})
