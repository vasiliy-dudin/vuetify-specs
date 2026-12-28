import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { VUETIFY_PACKAGE } from './paths.mjs'

// Props that never change the look, so they need no decision in the spec sheet.
const BEHAVIOUR_PROPS = new Set([
  'activeClass', 'closeLabel', 'symbol', 'draggable', 'exact', 'href', 'modelValue', 'replace', 'selectedClass', 'tag', 'theme', 'to', 'value',
  'autocomplete', 'autofocus', 'counterValue', 'id', 'maxErrors', 'modelModifiers', 'name', 'role', 'rules', 'validateOn', 'validationValue',
])

/** Returns the description of a component in web-types.json of Vuetify: props, slots, documentation link. */
export function readTag (component) {
  const file = join(VUETIFY_PACKAGE, 'dist/json/web-types.json')
  return JSON.parse(readFileSync(file, 'utf8')).contributions.html.tags.find(tag => tag.name === component)
}

/** Returns the props of a component that can change its look. */
export function visualProps (tag) {
  return tag.attributes.filter(attribute => !BEHAVIOUR_PROPS.has(attribute.name))
}

/** Returns the values that a prop allows by name, such as the variants. Empty for a prop without such a list. */
export function propValues ({ value }) {
  return [...new Set([...(value?.type ?? '').matchAll(/'([^']+)'/g)].map(([, name]) => name))]
}
