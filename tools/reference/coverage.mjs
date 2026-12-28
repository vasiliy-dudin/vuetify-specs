import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { caseProps, expandCases } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { readTag, visualProps } from './component-props.mjs'
import { classOf, readRules } from './css-rules.mjs'
import { findMatchedRules } from './matched-rules-in-page.mjs'
import { fileUrl, loadScenario, outputFolder } from './paths.mjs'
import { assertFresh } from './rendered.mjs'

const PAGE_READY = `(async () => {
  while (!document.querySelector('[data-case] > *')) await new Promise(requestAnimationFrame)
  return true
})()`

/** Loads every scenario of the component: VBtn, for example, is covered by VBtn and VBtnIcon together. */
async function scenariosOf (component) {
  const names = readdirSync(new URL('scenarios', import.meta.url)).map(file => file.replace('.mjs', ''))
  const scenarios = await Promise.all(names.map(async name => ({ name, scenario: await loadScenario(name) })))
  const found = scenarios.filter(({ scenario }) => scenario.component === component)
  if (!found.length) throw new Error(`No scenario renders ${component}.`)
  return found
}

async function matchedIn (send, { name, scenario }, rules) {
  assertFresh(name)
  await send('Page.navigate', { url: fileUrl(join(outputFolder(name), 'light.html')) })
  await evaluate(send, PAGE_READY)
  const pseudoByCase = Object.fromEntries(expandCases(scenario).map(({ key, axes }) => [key, scenario.states[axes.state].pseudo ?? []]))
  const options = { rules: rules.map(({ selector, atRules, style }) => ({ selector, atRules, hides: style.includes('display: none') })), pseudoByCase }
  return evaluate(send, `(${findMatchedRules})(${JSON.stringify(options)})`)
}

/** Returns the visual props that no case sets. Vuetify applies many of them by shared classes or inline styles, so the CSS of the component does not show them. */
function unsetProps (component, scenarios) {
  const tag = readTag(component)
  if (!tag) return []
  const set = new Set(scenarios.flatMap(({ scenario }) => expandCases(scenario).flatMap(({ axes }) => Object.keys(caseProps(scenario, axes)))))
  return visualProps(tag).map(({ name }) => name).filter(name => !set.has(name))
}

/** Joins rules that differ only in the value of size, density or variant, and lists the properties they set. */
function groupRules (rules) {
  const groups = new Map()
  for (const { selector, atRules, style } of rules) {
    const name = [selector.replace(/--(size|density|variant)-[a-z]+(-[a-z]+)*/g, '--$1-*'), ...atRules.map(({ name, params }) => `(@${name} ${params})`)].join(' ')
    const group = groups.get(name) ?? { count: 0, properties: new Set() }
    group.count++
    for (const declaration of style) group.properties.add(declaration.split(':')[0])
    groups.set(name, group)
  }
  return [...groups].map(([name, { count, properties }]) => `- \`${name}\`${count > 1 ? ` ×${count}` : ''}: ${[...properties].join(', ')}`)
}

function report (component, { own, fromParents }, props, notChecked, names) {
  const hasReason = text => Object.keys(notChecked).some(key => text.includes(key))
  const missing = own.filter(rule => !rule.isDrawn)
  const open = missing.filter(({ selector }) => !hasReason(selector))
  const openProps = props.filter(name => !hasReason(`prop:${name}`))
  const parents = [...new Set(fromParents.filter(rule => !rule.isDrawn).map(({ parent }) => parent))]
  const unused = Object.keys(notChecked).filter(key => ![...missing.map(({ selector }) => selector), ...props.map(name => `prop:${name}`)].some(text => text.includes(key)))
  const section = (title, lines) => (lines.length ? ['', `## ${title}`, ...lines] : [])
  return [
    `# ${component}: rules of vuetify.css that the scenarios ${names.join(', ')} draw`,
    `Drawn: ${own.length - missing.length} of ${own.length}. Left out with a reason: ${missing.length - open.length}. Not drawn: ${open.length}.`,
    ...section('Not drawn: add to a scenario, or to `notChecked` with a reason', groupRules(open)),
    ...section('Visual props that no case sets: the same', openProps.length ? [openProps.join(', ')] : []),
    ...section('Parents whose rules for this component are not drawn, see spec.mjs', parents.length ? [parents.join(', ')] : []),
    ...section('Reasons in `notChecked` that fit nothing', unused),
  ].join('\n')
}

async function main (component) {
  if (!component) throw new Error('Usage: node tools/reference/coverage.mjs <VName>, after render.mjs of its scenarios')
  const { own, fromParents } = readRules(component)
  if (!own.length) throw new Error(`vuetify.css has no rules for .${classOf(component)}: look at the components it is built from.`)
  const rules = [...own, ...fromParents]
  const scenarios = await scenariosOf(component)
  await withBrowser(async send => {
    for (const item of scenarios) for (const index of await matchedIn(send, item, rules)) rules[index].isDrawn = true
  })
  const notChecked = Object.assign({}, ...scenarios.map(({ scenario }) => scenario.notChecked))
  console.log(report(component, { own, fromParents }, unsetProps(component, scenarios), notChecked, scenarios.map(({ name }) => name)))
}

main(process.argv[2]).catch(error => {
  console.error(`coverage.mjs: ${error.message}`)
  process.exit(1)
})
