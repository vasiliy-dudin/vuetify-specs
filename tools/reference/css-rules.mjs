import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import postcss from 'postcss'
import { createElevationNamer } from './elevation.mjs'
import { VUETIFY_PACKAGE } from './paths.mjs'

// A list of what to leave out, not of what to keep: an unknown property then shows up instead of getting lost.
const NOT_VISIBLE = /^(transition|animation|cursor|pointer-events|(-webkit-)?user-select|will-change|touch-action|overscroll-behavior|scroll-|contain$|content$|content-visibility|backface-visibility|(-webkit-|-moz-)?appearance|-webkit-tap-highlight-color|-webkit-overflow-scrolling|forced-color-adjust)/
// Print, high-contrast and reduced-motion modes, and browsers without :focus-visible.
const OTHER_ENVIRONMENT = /@media[^@]*(print|forced-colors|prefers-)|@supports not selector|-webkit-touch-callout/
const RIGHT_TO_LEFT = '.v-locale--is-rtl'

/** Returns the CSS class of a component: VListItem → v-list-item. */
export function classOf (component) {
  return component.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`).slice(1)
}

function atRulesOf (rule) {
  const chain = []
  for (let node = rule.parent; node; node = node.parent) {
    if (node.type === 'atrule' && ['media', 'supports', 'container'].includes(node.name)) chain.unshift({ name: node.name, params: node.params })
  }
  return chain
}

/** Returns the components named in a selector, in order, without those inside :not(). */
function componentsIn (selector) {
  return [...selector.replace(/:not\([^)]*\)/g, '').matchAll(/\.(v(?:-[a-z0-9]+)+)/g)].map(match => match[1])
}

/**
 * Returns the rules of the compiled Vuetify CSS that style a component: its own, and those that apply inside another component.
 * Reads the CSS that the browser gets, so it does not depend on the extractor.
 */
export function readRules (component) {
  const classBase = classOf(component)
  const elevationOf = createElevationNamer()
  const describe = ({ prop, value }) => prop === 'box-shadow' && elevationOf(value) ? `${prop}: ${value} [= ${elevationOf(value)}]` : `${prop}: ${value}`
  const own = []
  const fromParents = []
  postcss.parse(readFileSync(join(VUETIFY_PACKAGE, 'dist/vuetify.css'), 'utf8')).walkRules(rule => {
    if (rule.parent.type === 'atrule' && rule.parent.name.endsWith('keyframes')) return
    const atRules = atRulesOf(rule)
    if (OTHER_ENVIRONMENT.test(atRules.map(({ name, params }) => `@${name} ${params}`).join(' '))) return
    const style = rule.nodes.filter(node => node.type === 'decl' && !NOT_VISIBLE.test(node.prop)).map(describe)
    if (!style.length) return
    for (const selector of rule.selectors) {
      const components = componentsIn(selector)
      if (!components.includes(classBase) || selector.includes(RIGHT_TO_LEFT)) continue
      const item = { selector: selector.replace(/\s+/g, ' '), atRules, style }
      if (components[0] === classBase) own.push(item)
      else fromParents.push({ ...item, parent: components[0] })
    }
  })
  return { own, fromParents }
}
