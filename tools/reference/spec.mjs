import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { readCode, readParentProps } from './component-code.mjs'
import { readTag, visualProps } from './component-props.mjs'
import { classOf, readRules } from './css-rules.mjs'
import { VUETIFY_PACKAGE } from './paths.mjs'
import { loadThemes, themeValue } from './theme.mjs'

const BLUEPRINT = join(VUETIFY_PACKAGE, 'lib/blueprints/md3.js')
const HAND_ROWS = [
  'Code: constants, inline styles and props of the inner components, such as the size of an icon (file "Code" in Sources)',
  'Without `color`: colour on a card and on the page (measure in Chrome)',
  'Parents: what each parent changes (the two sections about parents above, its `.sass`, Chrome with the parent)',
  'Text: size, weight, letter spacing, line height, transform; style or variables to bind',
  'Behaviour: long text, stretched width, which side grows, minimum and maximum sizes',
  'Examples: cases of the documentation page that the props do not suggest',
  'OSA: props used in the product',
  'Traps: every row of "Traps found on built components" in docs 06 checked',
]

/** Formats rules as "selector { style }"; rules with the same style, such as the same height in several sizes, share a line. */
function formatRules (rules) {
  const byStyle = new Map()
  for (const { selector, atRules, style } of rules) {
    const key = [...atRules.map(({ name, params }) => `@${name} ${params}`), style.join('; ')].join(' → ')
    byStyle.set(key, [...(byStyle.get(key) ?? []), selector])
  }
  return [...byStyle].map(([style, selectors]) => `- \`${selectors.join(', ')}\` { ${style} }`)
}

function stylesSection (component, { own }) {
  if (!own.length) return ['## Styles', `vuetify.css has no rules for .${classOf(component)}. Look for its styles in the components it is built from.`]
  return ['## Styles: rules of vuetify.css, in its order; which one wins and the final values are measured by render.mjs', ...formatRules(own)]
}

/** Lists the theme values that the rules read, as they are in the design tokens. */
function themeSection ({ own, fromParents }, themes) {
  const names = [...new Set([...own, ...fromParents].flatMap(({ style }) => style.join(';').match(/(?<=var\()--v-[\w-]+/g) ?? []))].sort()
  const used = names.filter(name => themeValue(themes.light, name) !== undefined)
  return [
    '## Theme values in these rules, Light | Dark (from vuetify-theme.js); the prop `color` can add any other theme colour',
    ...(used.length ? used.map(name => `- ${name}: ${themeValue(themes.light, name)} | ${themeValue(themes.dark, name)}`) : ['- none']),
  ]
}

/** Lists what the code of the component adds to the look; the rules above do not contain it. */
function codeSection (code) {
  return ['## Look set by code, not by the rules above', ...(code?.look.length ? code.look.map(effect => `- ${effect}`) : ['- none of the shared functions'])]
}

function parentPropsSection (component) {
  const given = readParentProps(component)
  return ['## Props that parents give to this component in code', ...(given.length ? given.map(({ parent, props }) => `- inside ${parent}: ${props}`) : ['- none'])]
}

/** Lists the rules that apply only inside another component, such as VChipGroup for a selected chip. */
function parentStylesSection ({ fromParents }) {
  return ['## Styles that parents give to this component', ...(fromParents.length ? formatRules(fromParents) : ['- none'])]
}

/** Lists where md3 sets defaults for this component inside another one, such as VBtn inside VBtnGroup. */
function nestedDefaults (defaults, component) {
  return Object.entries(defaults)
    .filter(([, value]) => value && typeof value === 'object' && value[component])
    .map(([parent, value]) => `- inside ${parent}: ${JSON.stringify(value[component])}`)
}

function defaultsSection (blueprint, component) {
  const own = blueprint.defaults[component]
  const ownValues = own ? Object.entries(own).filter(([, value]) => typeof value !== 'object' || value === null) : []
  return [
    '## Defaults of `md3`',
    ownValues.length ? ownValues.map(([prop, value]) => `- ${prop}: ${JSON.stringify(value)}`).join('\n') : '- none of its own',
    ...nestedDefaults(blueprint.defaults, component),
  ].filter(Boolean)
}

function propsSection (tag) {
  if (!tag) return ['## Props', 'Not in web-types.json.']
  const type = attribute => (attribute.value?.type ?? '').replace(/\s+/g, ' ').slice(0, 60)
  return [
    '## Props that can change the look: decide "built" or "not built, because …" for each',
    ...visualProps(tag).map(attribute => `- ${attribute.name} = ${attribute.default ?? 'none'} (${type(attribute)})`),
    `Slots: ${(tag.slots ?? []).map(slot => slot.name).join(', ') || 'none'}`,
  ]
}

function sourcesSection ({ fromParents }, tag, code) {
  return [
    '## Sources',
    `- Code: ${code?.file ?? 'no file of this name in lib/components'}; layers and SASS variables: the .sass files next to it`,
    `- Parents: ${[...new Set(fromParents.map(({ parent }) => parent))].join(', ') || 'none'}`,
    `- Documentation: ${tag?.['doc-url'] ?? 'none'} (API page; the examples are on the component page it links to)`,
  ]
}

async function main (component) {
  if (!component) throw new Error('Usage: node tools/reference/spec.mjs <VName>')
  const rules = readRules(component)
  const tag = readTag(component)
  const code = readCode(component)
  if (!rules.own.length && !tag) throw new Error(`${component} is neither in web-types.json nor in vuetify.css.`)
  const { md3 } = await import(pathToFileURL(BLUEPRINT).href)
  const themes = await loadThemes()
  const { version } = JSON.parse(readFileSync(join(VUETIFY_PACKAGE, 'package.json'), 'utf8'))
  const sections = [
    [`# ${component}: spec sheet draft (Vuetify ${version}, md3)`],
    defaultsSection(md3, component),
    propsSection(tag),
    stylesSection(component, rules),
    codeSection(code),
    parentPropsSection(component),
    parentStylesSection(rules),
    themeSection(rules, themes),
    sourcesSection(rules, tag, code),
    ['## Rows to fill by hand', ...HAND_ROWS.map(row => `- ${row}`)],
  ]
  console.log(sections.map(lines => lines.join('\n')).join('\n\n'))
}

main(process.argv[2]).catch(error => {
  console.error(`spec.mjs: ${error.message}`)
  process.exit(1)
})
