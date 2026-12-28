import { THEME_FILE, fileUrl } from './paths.mjs'

const KNOWN_SECTIONS = ['themes']
const KNOWN_THEME_SECTIONS = ['dark', 'colors', 'variables']

function assertKnown (value, known, place) {
  const unknown = Object.keys(value).filter(key => !known.includes(key))
  if (unknown.length) throw new Error(`${place} has sections that the scripts do not pass to Vuetify: ${unknown.join(', ')}. Support them in tools/reference/theme.mjs and page-template.mjs, or the comparison ignores them.`)
}

/** Returns the Light and Dark themes of the design tokens. Throws when the theme file holds settings that would be ignored. */
export async function loadThemes (themeFile = THEME_FILE) {
  const { default: theme } = await import(fileUrl(themeFile))
  assertKnown(theme, KNOWN_SECTIONS, themeFile)
  for (const [name, values] of Object.entries(theme.themes)) assertKnown(values, KNOWN_THEME_SECTIONS, `Theme "${name}" in ${themeFile}`)
  return theme.themes
}

/** Returns the value of a CSS variable of Vuetify, such as --v-theme-primary or --v-hover-opacity, in one theme. */
export function themeValue (theme, variable) {
  const name = variable.replace('--v-', '')
  return name.startsWith('theme-') && name.replace('theme-', '') in theme.colors
    ? theme.colors[name.replace('theme-', '')]
    : theme.variables[name]
}
