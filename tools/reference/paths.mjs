import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const OSA_MODULES = resolve(ROOT, '../omni-support-admin-frontend-master/vue3-app/node_modules')

export const TOKENS_REPOSITORY = resolve(ROOT, '../lenta-cs-design-tokens')
export const THEME_FILE = join(TOKENS_REPOSITORY, 'dist/vuetify-theme.js')
export const VUETIFY_PACKAGE = join(ROOT, 'node_modules/vuetify')
export const VUE_SCRIPT = join(ROOT, 'node_modules/vue/dist/vue.global.prod.js')

// The product already ships these fonts, so the reference draws the same glyphs without new packages.
export const FONT_STYLESHEETS = [
  join(OSA_MODULES, '@mdi/font/css/materialdesignicons.css'),
  join(OSA_MODULES, '@fontsource/roboto/400.css'),
  join(OSA_MODULES, '@fontsource/roboto/500.css'),
]

/** Returns the output folder of one scenario. */
export function outputFolder (scenarioName) {
  return join(ROOT, 'generated/reference', scenarioName)
}

/** Loads the scenario module with the given name. */
export async function loadScenario (scenarioName) {
  const module = await import(new URL(`./scenarios/${scenarioName}.mjs`, import.meta.url))
  return module.default
}

/** Returns a file:// address for a path. */
export function fileUrl (path) {
  return pathToFileURL(path).href
}
