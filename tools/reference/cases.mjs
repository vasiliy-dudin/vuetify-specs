/** Returns a stable text key for a set of axis values. */
export function caseKey (axes) {
  return Object.keys(axes).sort().map(name => `${name}=${axes[name]}`).join(', ')
}

function combinations (matrix) {
  return Object.entries(matrix).reduce(
    (sets, [name, values]) => sets.flatMap(set => values.map(value => ({ ...set, [name]: value }))),
    [{}],
  )
}

/** Returns every case of the scenario, without duplicates, with defaults filled in. */
export function expandCases (scenario) {
  const cases = new Map()
  for (const matrix of scenario.matrices) {
    for (const combination of combinations(matrix)) {
      const axes = { ...scenario.defaults, ...combination }
      cases.set(caseKey(axes), axes)
    }
  }
  return [...cases].map(([key, axes]) => ({ key, axes }))
}

/** Returns the Vue props of a case: the fixed props of the scenario, then its axes, with virtual axes and the state replaced by the props they stand for. */
export function caseProps (scenario, axes) {
  const { state, ...others } = axes
  const props = Object.entries(others).map(([name, value]) => scenario.virtualAxes?.[name]?.[value] ?? { [name]: value })
  return Object.assign({}, scenario.props, ...props, scenario.states[state].props)
}

// A target may take only some variants of a set, such as one value of Extended; the others belong to another target.
/** Tells whether a variant of a Figma set is compared by this target. */
export const belongsToTarget = (variantAxes, target) => Object.entries(target.variants ?? {}).every(([property, value]) => variantAxes[property] === value)

/** Translates Figma variant properties to scenario axes. Returns null when a value has no Vuetify counterpart. */
export function toScenarioAxes (variantAxes, mapping) {
  const axes = {}
  for (const [property, value] of Object.entries(variantAxes)) {
    const { axis, values } = mapping[property] ?? {}
    const translated = values ? values[value] : value
    if (!axis || translated === undefined) return null
    axes[axis] = translated
  }
  return axes
}
