import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { THEME_FILE, VUETIFY_PACKAGE, outputFolder } from './paths.mjs'

const HASH_FILE = 'inputs.sha256'
// VBtn.mjs holds the axes and states that the other scenarios import.
const ENGINE_FILES = ['render.mjs', 'measure-in-page.mjs', 'page-template.mjs', 'page-session.mjs', 'theme.mjs', 'cases.mjs', 'scenarios/VBtn.mjs']

/** Returns a hash of everything that the measurement of a scenario depends on: engine, scenario, theme, Vuetify version. */
function hashInputs (scenarioName) {
  const own = [...ENGINE_FILES, `scenarios/${scenarioName}.mjs`].map(file => fileURLToPath(new URL(file, import.meta.url)))
  const hash = createHash('sha256')
  for (const file of [...own, THEME_FILE, join(VUETIFY_PACKAGE, 'package.json')]) hash.update(readFileSync(file, 'utf8').replace(/\r\n/g, '\n'))
  return hash.digest('hex')
}

/** Saves the measurement of a scenario together with the hash of its inputs. */
export function saveRendered (scenarioName, measured) {
  const folder = outputFolder(scenarioName)
  writeFileSync(join(folder, 'vuetify.json'), JSON.stringify(measured, null, 2))
  writeFileSync(join(folder, HASH_FILE), hashInputs(scenarioName))
}

/** Throws when the scenario was not rendered, or was rendered before its inputs changed: an old measurement hides new mistakes. */
export function assertFresh (scenarioName) {
  const file = join(outputFolder(scenarioName), HASH_FILE)
  if (existsSync(file) && readFileSync(file, 'utf8') === hashInputs(scenarioName)) return
  throw new Error(`The measurement of Vuetify for ${scenarioName} is missing or older than the scripts, the scenario, the theme or Vuetify. Run: node tools/reference/render.mjs ${scenarioName}`)
}

/** Returns the measured cases of a scenario by theme and case key. */
export function readRendered (scenarioName) {
  assertFresh(scenarioName)
  const measured = JSON.parse(readFileSync(join(outputFolder(scenarioName), 'vuetify.json'), 'utf8'))
  return Object.fromEntries(Object.entries(measured).map(([theme, cases]) => [theme, new Map(cases.map(item => [item.key, item]))]))
}
