import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { VUETIFY_PACKAGE } from './paths.mjs'

const ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const STYLE_TOKENS = join(ROOT, 'generated/style-tokens')
const WEB_TYPES = join(VUETIFY_PACKAGE, 'dist/json/web-types.json')
const BLUEPRINT = join(VUETIFY_PACKAGE, 'lib/blueprints/md3.js')
const SERVICE_KEYS = ['$meta', 'usedInContexts', 'figmaVariableCandidates', 'propDefaults']
// Props that never change the look, so they need no decision in the spec sheet.
const BEHAVIOUR_PROPS = new Set([
  'activeClass', 'closeLabel', 'symbol', 'draggable', 'exact', 'href', 'modelValue', 'replace', 'selectedClass', 'tag', 'theme', 'to', 'value',
])
const HAND_ROWS = [
  'Without `color`: colour on a card and on the page (measure in Chrome)',
  'Parents: what each component of "Parents" changes (its `.sass`, Chrome with the parent)',
  'Text: size, weight, letter spacing, line height, transform; style or variables to bind',
  'Behaviour: long text, stretched width, which side grows, minimum and maximum sizes',
  'Examples: cases of the documentation page that the props do not suggest',
  'OSA: props used in the product',
  'Traps: every row of "Traps found on built components" in docs 06 checked',
]

/** Formats one CSS value of the extractor JSON: the CSS variable when there is one, else the value. */
function formatValue (value) {
  return typeof value === 'object' && value !== null ? value.var ?? value.value : String(value)
}

function formatRule (rule) {
  return Object.entries(rule).map(([property, value]) => `${property}: ${formatValue(value)}`).join('; ')
}

/** Groups the style keys by their first condition, such as "variant" or "state". */
function groupStyleKeys (styles) {
  const groups = new Map()
  for (const key of Object.keys(styles).filter(key => !SERVICE_KEYS.includes(key))) {
    const group = key === 'base' ? 'base' : key.split(' ')[0].split(':')[0]
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(key)
  }
  return groups
}

function stylesSection (styles) {
  if (!styles) return ['## Styles', 'No extractor JSON: the component has no CSS of its own. Look for its styles in the components it is built from.']
  const lines = ['## Styles, by condition (CSS variable where there is one)']
  for (const [group, keys] of groupStyleKeys(styles)) {
    lines.push(`### ${group}`, ...keys.map(key => `- \`${key}\`: ${formatRule(styles[key])}`))
  }
  return lines
}

/** Lists where md3 sets defaults for this component inside another one, such as VBtn inside VBtnGroup. */
function nestedDefaults (defaults, component) {
  return Object.entries(defaults)
    .filter(([, value]) => value && typeof value === 'object' && value[component])
    .map(([parent, value]) => `- inside ${parent}: ${JSON.stringify(value[component])}`)
}

function defaultsSection (blueprint, component, styles) {
  const own = blueprint.defaults[component]
  const ownValues = own ? Object.entries(own).filter(([, value]) => typeof value !== 'object' || value === null) : []
  return [
    '## Defaults of `md3`',
    ownValues.length ? ownValues.map(([prop, value]) => `- ${prop}: ${JSON.stringify(value)}`).join('\n') : '- none of its own',
    ...nestedDefaults(blueprint.defaults, component),
    styles?.propDefaults ? `- extractor \`propDefaults\`: ${JSON.stringify(styles.propDefaults)}` : '',
  ].filter(Boolean)
}

function propsSection (tag) {
  if (!tag) return ['## Props', 'Not in web-types.json.']
  const visual = tag.attributes.filter(attribute => !BEHAVIOUR_PROPS.has(attribute.name))
  const type = attribute => (attribute.value?.type ?? '').replace(/\s+/g, ' ').slice(0, 60)
  return [
    '## Props that can change the look: decide "built" or "not built, because …" for each',
    ...visual.map(attribute => `- ${attribute.name} = ${attribute.default ?? 'none'} (${type(attribute)})`),
    `Slots: ${(tag.slots ?? []).map(slot => slot.name).join(', ') || 'none'}`,
  ]
}

function sourcesSection (component, styles, tag) {
  const folder = join(VUETIFY_PACKAGE, 'lib/components', component)
  return [
    '## Sources',
    `- Layers and SASS variables: ${existsSync(folder) ? folder : 'no folder of this name, look in the parent component'}`,
    `- Parents (usedInContexts): ${styles?.usedInContexts?.join(', ') || 'none'}`,
    `- Documentation: ${tag?.['doc-url'] ?? 'none'} (API page; the examples are on the component page it links to)`,
  ]
}

async function main (component) {
  if (!component) throw new Error('Usage: node tools/reference/spec.mjs <VName>')
  const stylesFile = join(STYLE_TOKENS, `${component}.json`)
  const styles = existsSync(stylesFile) ? JSON.parse(readFileSync(stylesFile, 'utf8')) : null
  const tags = JSON.parse(readFileSync(WEB_TYPES, 'utf8')).contributions.html.tags
  const { md3 } = await import(pathToFileURL(BLUEPRINT).href)
  const tag = tags.find(item => item.name === component)
  if (!styles && !tag) throw new Error(`${component} is neither in web-types.json nor in generated/style-tokens.`)
  const version = styles?.$meta?.vuetifyVersion ?? 'unknown'
  const sections = [
    [`# ${component}: spec sheet draft (Vuetify ${version}, md3)`],
    defaultsSection(md3, component, styles),
    propsSection(tag),
    stylesSection(styles),
    sourcesSection(component, styles, tag),
    ['## Rows to fill by hand', ...HAND_ROWS.map(row => `- ${row}`)],
  ]
  console.log(sections.map(lines => lines.join('\n')).join('\n\n'))
}

main(process.argv[2]).catch(error => {
  console.error(`spec.mjs: ${error.message}`)
  process.exit(1)
})
