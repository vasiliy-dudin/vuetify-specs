const COMMON_GROUPS = ['schemes', 'text', 'tonal', 'border', 'states']
const STATE_LAYERS = /^(State|Focus)$/
// Two variables with one formula, such as tonal/primary and states/primary/activated, differ only in what they are for.
const PURPOSES = [
  { name: /^text\//, allows: ({ kind }) => kind === 'content', purpose: 'for text and icons' },
  { name: /^tonal\//, allows: ({ kind, layer }) => kind === 'area' && !STATE_LAYERS.test(layer), purpose: 'for the background of tonal' },
  { name: /^states\//, allows: ({ kind, layer }) => kind !== 'content' && STATE_LAYERS.test(layer), purpose: 'for the layers State and Focus' },
  { name: /^border\/|\/border/, allows: ({ kind }) => kind === 'line', purpose: 'for strokes' },
  { name: /\/bg/, allows: ({ kind }) => kind === 'area', purpose: 'for backgrounds' },
]

/** Returns what a variable is for when it is bound somewhere else, or null. ownGroups are the token groups of the component, such as input. */
export function findWrongPurpose (variable, place, ownGroups = []) {
  const [group] = variable.split('/')
  if (![...COMMON_GROUPS, ...ownGroups].includes(group)) return `the group ${group} is not for this component`
  return PURPOSES.find(({ name, allows }) => name.test(variable) && !allows(place))?.purpose ?? null
}
