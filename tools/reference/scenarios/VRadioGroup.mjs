import { createGroupScenario } from './VCheckboxGroup.mjs'

export default createGroupScenario({
  component: 'VRadioGroup',
  item: 'v-radio',
  modelValue: 1,
  figmaTarget: { name: 'Radio Group', nodeId: '15904:31457', frames: { dark: '15904:41735' } },
  notChecked: { 'prop:defaultsTarget': 'behaviour, not look', 'prop:type': 'behaviour, not look', 'prop:height': 'has no effect on the group', 'prop:indeterminateIcon': 'VRadio has no indeterminate' },
})
