import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { VUETIFY_PACKAGE } from './paths.mjs'

const COMPONENTS = join(VUETIFY_PACKAGE, 'lib/components')
// Shared functions of Vuetify that change the look by classes or inline styles, so the CSS rules of the component do not show it.
const LOOK_FUNCTIONS = {
  'useColor|useTextColor|useBackgroundColor|useVariant': 'colours: classes `bg-*` and `text-*` that Vuetify generates from the theme, or an inline colour',
  useRounded: 'radius: classes `rounded-*`',
  useElevation: 'shadow: classes `elevation-*`',
  useBorder: 'border: classes `border-*`',
  useDimension: 'width, height and their limits: inline style',
  useSize: 'size: inline style for a number, a class for a name',
  'usePosition|useLocation': 'position: classes and inline style',
}

/** Returns the path of the compiled code of every component by name. */
export function componentFiles () {
  const files = readdirSync(COMPONENTS, { recursive: true }).filter(file => /^V\w+\.js$/.test(basename(file)))
  return new Map(files.map(file => [basename(file, '.js'), join(COMPONENTS, file)]))
}

/** Returns the text from an opening brace to the matching closing one. */
function blockAt (text, start) {
  let depth = 0
  for (let index = start; index < text.length; index++) {
    if (text[index] === '{') depth++
    if (text[index] === '}' && --depth === 0) return text.slice(start, index + 1)
  }
  return text.slice(start)
}

/** Lists the props that other components give to this one in their code: VToolbar, for example, makes its buttons `variant: 'text'`. */
export function readParentProps (component) {
  const givenProps = new RegExp(`\\b${component}: (?=\\{)`, 'g')
  return [...componentFiles()].flatMap(([parent, file]) => {
    if (parent === component) return []
    const code = readFileSync(file, 'utf8')
    const fromVariables = [...code.matchAll(new RegExp(`\\b${component}: ([\\w.]+)`, 'g'))].map(([, name]) => ({ parent, props: `the value of \`${name}\`, read ${file}` }))
    const written = [...code.matchAll(givenProps)].map(match => {
      const props = blockAt(code, match.index + match[0].length).replace(/toRef\(\(\) => (.*?)\)(?=,?\n)/g, '$1').replace(/\s+/g, ' ')
      return { parent, props }
    })
    return [...written, ...fromVariables]
  })
}

/** Returns a component and those whose props it takes over whole, such as VTextField, VInput and VField: their styles are its look. */
export function readFamily (component) {
  const files = componentFiles()
  const family = new Set([component])
  for (const name of family) {
    const code = files.has(name) ? readFileSync(files.get(name), 'utf8') : ''
    for (const [, base] of code.matchAll(/\.\.\.(?:omit\()?make(V[A-Z]\w+?)Props\(/g)) family.add(base)
  }
  return [...family]
}

/** Returns the path of a component's code and what that code adds to the look besides the CSS rules. */
export function readCode (component) {
  const file = componentFiles().get(component)
  if (!file) return null
  const code = readFileSync(file, 'utf8')
  const look = Object.entries(LOOK_FUNCTIONS).filter(([names]) => new RegExp(`\\b(${names})\\(`).test(code)).map(([, effect]) => effect)
  return { file, look }
}
