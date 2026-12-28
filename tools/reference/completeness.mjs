import { join } from 'node:path'
import { caseProps, expandCases } from './cases.mjs'
import { componentFiles, readFamily } from './component-code.mjs'
import { propValues, readTag, visualProps } from './component-props.mjs'
import { classOf, readRules } from './css-rules.mjs'
import { VUETIFY_PACKAGE, fileUrl } from './paths.mjs'

// Where a component stands, how wide it is and how it moves: an instance in Figma has these by itself.
const PLACE_PROPS = new Set([
  'absolute', 'app', 'appear', 'layout', 'location', 'maxHeight', 'maxWidth', 'minHeight', 'minWidth', 'offset', 'order', 'position', 'ripple', 'transition', 'width',
])

const ruleKey = ({ selector, atRules }) => JSON.stringify([selector, atRules])

/** Returns the classes of the other components built on the same base: VInput has rules for VSlider, which a text field never holds. */
function siblingClasses (component, family) {
  const bases = family.filter(name => name !== component)
  return [...componentFiles().keys()].filter(name => !family.includes(name) && readFamily(name).some(base => bases.includes(base))).map(classOf)
}

/**
 * Returns the rules of a component together with those of the components whose props it takes over whole.
 * The look of VTextField is written for VField and VInput: its own class has only a few rules.
 */
export function readFamilyRules (component) {
  const family = readFamily(component)
  const classes = new Set(family.map(classOf))
  const all = new Map(family.flatMap(name => {
    const { own, fromParents } = readRules(name)
    return [...own.map(rule => ({ ...rule, parent: classOf(name) })), ...fromParents]
  }).map(rule => [ruleKey(rule), rule]))
  const siblings = siblingClasses(component, family)
  const namesSibling = ({ selector }) => siblings.some(name => new RegExp(`\\.${name}(?![a-z0-9])`).test(selector))
  const rules = [...all.values()].filter(rule => !namesSibling(rule))
  return { family, own: rules.filter(({ parent }) => classes.has(parent)), fromParents: rules.filter(({ parent }) => !classes.has(parent)) }
}

/** Returns what the cases do not set: visual props, and the allowed values of the props that have a list of them. */
export async function findUnsetProps (component, scenarios) {
  const tag = readTag(component)
  if (!tag) return []
  const { md3 } = await import(fileUrl(join(VUETIFY_PACKAGE, 'lib/blueprints/md3.js')))
  // A case that does not set a prop draws its default: that of md3, or else of the component.
  const defaultOf = attribute => String(md3.defaults[component]?.[attribute.name] ?? attribute.default ?? '').replaceAll("'", '')
  const cases = scenarios.flatMap(({ scenario }) => expandCases(scenario).map(({ axes }) => caseProps(scenario, axes)))
  return visualProps(tag).filter(({ name }) => !PLACE_PROPS.has(name)).flatMap(attribute => {
    const { name } = attribute
    const isSet = cases.some(props => name in props)
    const used = new Set(cases.filter(props => name in props).map(props => String(props[name])))
    const values = propValues(attribute)
    if (cases.some(props => !(name in props))) used.add(defaultOf(attribute))
    if (!isSet && !values.length) return [`prop:${name}`]
    // Values are listed one by one even when no case sets the prop: a missing variant must not hide behind its name.
    return values.filter(value => !used.has(value)).map(value => `prop:${name}=${value}`)
  })
}

/** Returns the reason that a scenario gives for leaving an item out, or undefined. An item is a selector, prop:<name>, prop:<name>=<value> or state:<a>+<b>. */
export function reasonFor (item, notChecked) {
  const isNamed = /^(prop|state):/.test(item)
  const key = Object.keys(notChecked).find(text => isNamed ? item === text || item.startsWith(`${text}=`) : item.includes(text))
  return key && { key, reason: notChecked[key] }
}
