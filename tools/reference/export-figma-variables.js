// Read-only script for the Figma tool use_figma. Returns the names of all local variables and the Light and Dark
// values of the colours, because REST gives only variable IDs. Save the output with save-figma-output.mjs --variables.
const MODES = ['Light', 'Dark']
const ALPHA_PRECISION = 10000
// Claude Code writes a result of about this length to a file instead of the agent's context. JSON ignores the spaces.
const PADDED_LENGTH = 60000

const variables = await figma.variables.getLocalVariablesAsync()
const collections = new Map((await figma.variables.getLocalVariableCollectionsAsync()).map(collection => [collection.id, collection]))
const byId = new Map(variables.map(variable => [variable.id, variable]))

function resolveVariable (id, modeName) {
  const variable = byId.get(id)
  const mode = collections.get(variable.variableCollectionId).modes.find(item => item.name === modeName)
  return resolveValue(variable.valuesByMode[mode?.modeId ?? Object.keys(variable.valuesByMode)[0]], modeName)
}

function resolveValue (value, modeName) {
  if (value.type === 'VARIABLE_ALIAS') return resolveVariable(value.id, modeName)
  if (value.color) {
    const [red, green, blue, alpha] = resolveValue(value.color, modeName)
    return [red, green, blue, alpha * value.opacity / 100]
  }
  return [...[value.r, value.g, value.b].map(channel => Math.round(channel * 255)), value.a ?? 1]
}

// "name|red green blue alpha|…", the second colour only when Dark differs. Other types need no value: REST gives the result.
function describe (variable) {
  if (variable.resolvedType !== 'COLOR') return variable.name
  const values = MODES.map(mode => resolveVariable(variable.id, mode))
    .map(([red, green, blue, alpha]) => [red, green, blue, Math.round(alpha * ALPHA_PRECISION) / ALPHA_PRECISION].join(' '))
  return [variable.name, ...new Set(values)].join('|')
}

const modes = [...collections.values()].flatMap(collection => collection.modes).filter(mode => MODES.includes(mode.name))
return JSON.stringify({
  variables: Object.fromEntries(variables.map(variable => [variable.id, describe(variable)])),
  modes: Object.fromEntries(modes.map(mode => [mode.modeId, mode.name])),
}).padEnd(PADDED_LENGTH)
