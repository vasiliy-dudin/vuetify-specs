import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { loadThemes } from './theme.mjs'

const FOLDER = resolve(fileURLToPath(new URL('.', import.meta.url)))
// Saved output of export-figma-variables.js. It is committed, so a check needs use_figma only after the tokens changed.
const TABLE_FILE = join(FOLDER, 'figma-variables.json')
const CHANNEL_TOLERANCE = 1
const TOKENS_FILE = resolve(FOLDER, '../../../lenta-cs-design-tokens/dist/tokens.json')
const REFRESH_HINT = 'Run export-figma-variables.js with use_figma and save it with: node tools/reference/save-figma-output.mjs --variables'

const tokensHash = () => existsSync(TOKENS_FILE) ? createHash('sha256').update(readFileSync(TOKENS_FILE)).digest('hex') : null

function parseColor (text) {
  const [red, green, blue, alpha] = text.split(' ').map(Number)
  return { rgb: [red, green, blue], a: alpha }
}

function parseVariable (text) {
  const [name, light, dark = light] = text.split('|')
  return { name, modes: light ? { Light: parseColor(light), Dark: parseColor(dark) } : null }
}

/** Returns the theme colours whose variable in the table has another value than the tokens, so Figma is behind the tokens. */
async function outdatedColors (variables) {
  const byName = new Map(Object.values(variables).map(parseVariable).map(variable => [variable.name, variable.modes]))
  const { light, dark } = await loadThemes()
  const channelsOf = color => (color.startsWith('#') ? color.match(/[\da-f]{2}/gi).map(pair => parseInt(pair, 16)) : color.match(/[\d.]+/g).map(Number)).slice(0, 3)
  const isSame = (modes, mode, color) => channelsOf(color).every((channel, index) => Math.abs(channel - modes[mode].rgb[index]) <= CHANNEL_TOLERANCE)
  return Object.keys(light.colors).filter(name => {
    const modes = byName.get(`schemes/${name}`)
    return !modes || !isSame(modes, 'Light', light.colors[name]) || !isSame(modes, 'Dark', dark.colors[name])
  })
}

/** Saves the output of export-figma-variables.js with a fingerprint of the tokens it belongs to. Returns the file path. */
export async function saveVariables (output) {
  const { variables, modes } = JSON.parse(output)
  const outdated = await outdatedColors(variables)
  if (outdated.length) console.error(`Warning: Figma is behind the tokens in ${outdated.length} colours: ${outdated.join(', ')}. Every comparison warns until the variables are updated in Figma and exported again.`)
  // Without the fingerprint the table never counts as up to date.
  writeFileSync(TABLE_FILE, JSON.stringify({ tokensHash: outdated.length ? null : tokensHash(), modes, variables }, null, 1) + '\n')
  return TABLE_FILE
}

/** Returns the variables by ID, each with its name and its colours by mode, and the mode names by ID. Warns when the tokens changed since. */
export function loadVariables () {
  if (!existsSync(TABLE_FILE)) throw new Error(`No ${TABLE_FILE}. ${REFRESH_HINT}`)
  const { tokensHash: savedHash, modes, variables } = JSON.parse(readFileSync(TABLE_FILE, 'utf8'))
  if (savedHash !== tokensHash()) console.error(`Warning: the variable table does not belong to the current tokens.json, so its colours may be old. After the variables are updated in Figma: ${REFRESH_HINT}`)
  return { modes, byId: new Map(Object.entries(variables).map(([id, text]) => [id, parseVariable(text)])) }
}
