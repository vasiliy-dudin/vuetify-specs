import { readdirSync } from 'node:fs'
import { join } from 'node:path'
import { caseProps, expandCases } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { findUnsetProps, readFamilyRules, reasonFor } from './completeness.mjs'
import { classOf } from './css-rules.mjs'
import { findMatchedRules } from './matched-rules-in-page.mjs'
import { fileUrl, loadScenario, outputFolder } from './paths.mjs'
import { assertFresh } from './rendered.mjs'
import { findNewPairs } from './state-pairs.mjs'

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

/** Splits items into those without a reason and those left out on purpose. */
function sortByReason (items, notChecked) {
  const explained = items.map(item => ({ item, reason: reasonFor(item, notChecked)?.reason }))
  return { open: explained.filter(({ reason }) => !reason).map(({ item }) => item), leftOut: explained.filter(({ reason }) => reason) }
}

// The start of a reason that says the kit lacks something. The report repeats these, so that they reach the user.
const NOT_BUILT = 'not built'

const isValue = item => /^prop:[^=]+=/.test(item)

/** Groups what Vuetify has and the kit lacks by the reason. Of several rules with one reason the first stands for all. */
function gapsByReason (leftOut) {
  const gaps = new Map()
  for (const { item, reason } of leftOut) {
    if (!isValue(item) && !reason.startsWith(NOT_BUILT)) continue
    const items = gaps.get(reason) ?? []
    if (!items.length || /^(prop|state):/.test(item)) gaps.set(reason, [...items, item])
  }
  return gaps
}

const section = (title, lines) => (lines.length ? ['', `## ${title}`, ...lines] : [])

function report ({ component, family, own, fromParents, props, pairs, notChecked, names }) {
  const missing = own.filter(rule => !rule.isDrawn)
  const { open: openSelectors, leftOut: leftOutRules } = sortByReason(missing.map(({ selector }) => selector), notChecked)
  const openRules = missing.filter(({ selector }) => openSelectors.includes(selector))
  const { open: openProps, leftOut: leftOutProps } = sortByReason(props, notChecked)
  const { open: openPairs, leftOut: leftOutPairs } = sortByReason(pairs.map(({ item }) => item), notChecked)
  const variantsOf = item => pairs.find(pair => pair.item === item).variants.join(', ')
  const parents = [...new Set(fromParents.filter(rule => !rule.isDrawn).map(({ parent }) => parent))]
  const usedKeys = new Set([...missing.map(({ selector }) => selector), ...props, ...pairs.map(({ item }) => item)].map(item => reasonFor(item, notChecked)?.key))
  const openCount = openRules.length + openProps.length + openPairs.length
  const gaps = gapsByReason([...leftOutProps, ...leftOutPairs, ...leftOutRules])
  return [
    `# ${component}: is everything that Vuetify can draw in the scenarios ${names.join(', ')}`,
    openCount ? `NOT COMPLETE: ${openProps.length} props or values, ${openPairs.length} pairs of states and ${openRules.length} rules have neither a case nor a reason.` : 'COMPLETE: everything has a case or a reason.',
    `Rules of ${family.join(', ')}: ${own.length - missing.length} of ${own.length} drawn.`,
    ...section('Values of drawn props without a case', openProps.filter(isValue).map(item => `- ${item}`)),
    ...section('Props that no case sets', openProps.some(item => !isValue(item)) ? [openProps.filter(item => !isValue(item)).join(', ')] : []),
    ...section('Pairs of states that look like no drawn state', openPairs.map(item => `- ${item}: ${variantsOf(item)}`)),
    ...section('Rules without a case', groupRules(openRules)),
    ...section('Parents whose rules for this component are not drawn, see spec.mjs', parents.length ? [parents.join(', ')] : []),
    ...section('Vuetify has it, the kit does not: name this to the user', [...gaps].map(([reason, items]) => `- ${items.join(', ')}: ${reason}`)),
    ...section('Reasons in `notChecked` that fit nothing', [Object.keys(notChecked).filter(key => !usedKeys.has(key)).join(', ')].filter(Boolean)),
  ].join('\n')
}

async function main (component) {
  if (!component) throw new Error('Usage: node tools/reference/coverage.mjs <VName>, after render.mjs of its scenarios')
  const { family, own, fromParents } = readFamilyRules(component)
  if (!own.length) throw new Error(`vuetify.css has no rules for .${classOf(component)}: look at the components it is built from.`)
  const rules = [...own, ...fromParents]
  const scenarios = await scenariosOf(component)
  const pairs = await withBrowser(async send => {
    for (const item of scenarios) for (const index of await matchedIn(send, item, rules)) rules[index].isDrawn = true
    return findNewPairs(send, scenarios[0])
  })
  const notChecked = Object.assign({}, ...scenarios.map(({ scenario }) => scenario.notChecked))
  console.log(report({ component, family, own, fromParents, props: await findUnsetProps(component, scenarios), pairs, notChecked, names: scenarios.map(({ name }) => name) }))
}

main(process.argv[2]).catch(error => {
  console.error(`coverage.mjs: ${error.message}`)
  process.exit(1)
})
