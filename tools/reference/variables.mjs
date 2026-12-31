import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { belongsToTarget, caseKey, expandCases, toScenarioAxes } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { parseColor } from './colour.mjs'
import { variantAxes } from './figma-json.mjs'
import { collectFigmaPaints } from './figma-paints.mjs'
import { getNodes } from './figma-rest.mjs'
import { loadVariables } from './figma-variables.mjs'
import { loadMarkerTheme } from './marker-theme.mjs'
import { openPage } from './page-session.mjs'
import { collectPaintsInPage } from './paints-in-page.mjs'
import { loadScenario, outputFolder } from './paths.mjs'
import { describeVariants, table } from './report.mjs'
import { createNamer, findWrongVariables } from './variable-meaning.mjs'
import { findWrongPurpose } from './variable-purpose.mjs'

const THEMES = ['light', 'dark']
// A target without colours of its own (pixels: false) is skipped: its parent sets them. A target with variablesOf has colours that only its pixels cannot be compared.
const idOf = target => target.variablesOf ?? target.nodeId
const KIND_NAMES = { area: 'fill', line: 'stroke', content: 'text or icon' }

function parsePaints (paintsByCase) {
  return new Map(Object.entries(paintsByCase).map(([key, paints]) => [key, paints
    .map(({ kind, color, opacity }) => ({ kind, ...parseColor(color), opacity }))
    .map(({ kind, rgb, a, opacity }) => ({ kind, rgb, a: a * opacity }))
    .filter(paint => paint.a > 0)]))
}

/** Renders the scenario in the marker theme and returns the drawn colours of every case by theme. */
async function readVuetifyPaints (scenarioName, scenario, themes) {
  const cases = expandCases(scenario)
  const folder = outputFolder(scenarioName)
  mkdirSync(folder, { recursive: true })
  return withBrowser(async send => {
    const paints = {}
    for (const themeName of THEMES) {
      await openPage(send, { scenario, cases, file: join(folder, `markers-${themeName}.html`), themeName, themes })
      paints[themeName] = parsePaints(await evaluate(send, `(${collectPaintsInPage})(${JSON.stringify({ rootSelector: scenario.rootSelector })})`))
    }
    return paints
  })
}

/** Writes the colour of a variant as <color>, so that the same mistake in eight colours takes one row. */
function hideColor (text, color) {
  return color && color !== 'none' ? text.replaceAll(new RegExp(`(?<=[/-])${color}(?=$|[/ ])`, 'g'), '<color>') : text
}

/** Finds variables with the right value and another purpose. They look the same in both themes, so this check needs no theme. */
function checkPurposes (figmaPaints, axes, { scenario, variables }) {
  return figmaPaints.filter(({ variable }) => variables.byId.has(variable)).flatMap(({ kind, layer, variable }) => {
    const { name } = variables.byId.get(variable)
    const purpose = findWrongPurpose(name, { kind, layer }, scenario.tokenGroups)
    if (!purpose) return []
    const finding = { axes, problem: 'purpose', place: `${KIND_NAMES[kind]} of ${layer}`, variable: hideColor(name, axes.color), expected: purpose.startsWith('for') ? `the variable is ${purpose}` : purpose }
    return THEMES.map(theme => ({ ...finding, theme }))
  })
}

function checkVariant (variant, axes, { target, scenario, paints, variables, marker, namers }) {
  const key = caseKey({ ...scenario.defaults, ...axes })
  const figmaPaints = collectFigmaPaints(variant, target.shownLayers)
  const meanings = THEMES.flatMap(theme => {
    const context = { nameOf: id => variables.byId.get(id)?.name ?? 'deleted or external variable', valueOf: name => marker.valueOf(name, theme) }
    return findWrongVariables(figmaPaints, paints[theme].get(key), context).map(({ kind, layer, variable, problem, expected }) => ({
      axes,
      theme,
      problem,
      place: `${KIND_NAMES[kind]} of ${layer}`,
      variable: hideColor(variable, axes.color),
      expected: [...new Set(expected.map(color => hideColor(namers[theme](color), axes.color)))].join('; ') || 'nothing more of this kind',
    }))
  })
  return [...meanings, ...checkPurposes(figmaPaints, axes, { scenario, variables })]
}

function groupRows (findings, allAxes) {
  const groups = Map.groupBy(findings, ({ place, variable, problem, expected }) => JSON.stringify([place, variable, problem, expected]))
  return [...groups.values()].map(items => {
    const variants = [...new Map(items.map(({ axes }) => [JSON.stringify(axes), axes])).values()]
    const themes = new Set(items.map(({ theme }) => theme))
    const [{ place, variable, problem, expected }] = items
    return [place, variable, problem, expected, themes.size === THEMES.length ? 'both' : [...themes][0], describeVariants(variants, allAxes), variants.length]
  })
}

function targetReport (target, document, context) {
  const variants = document.type === 'COMPONENT_SET' ? document.children : [document]
  const compared = variants.map(variant => ({ variant, properties: variantAxes(variant) }))
    .filter(({ properties }) => belongsToTarget(properties, target))
    .map(({ variant, properties }) => ({ variant, axes: toScenarioAxes(properties, target.axes) }))
    .filter(({ axes }) => axes)
    .map(({ variant, axes }) => ({ variant, axes: { ...axes, ...target.fixedAxes } }))
    .filter(({ axes }) => context.paints.light.has(caseKey({ ...context.scenario.defaults, ...axes })))
  const found = compared.flatMap(({ variant, axes }) => checkVariant(variant, axes, { ...context, target }))
  const reasons = { ...context.scenario.acceptedVariables, ...target.acceptedVariables }
  const figmaOnly = { ...context.scenario.figmaOnlyVariables, ...target.figmaOnlyVariables }
  // A colour that Vuetify does not draw is accepted only by its own list, so that a wrong colour is not hidden by a reason about opacity.
  const reasonOf = ({ place, variable, problem }) => (problem === 'opacity' ? reasons : figmaOnly)[`${place}: ${variable}`]
  const findings = found.filter(finding => !reasonOf(finding))
  const accepted = [...new Set(found.filter(reasonOf).map(finding => `- ${finding.place}: ${finding.variable}. ${reasonOf(finding)}`))]
  const failed = new Set(findings.map(({ axes }) => JSON.stringify(axes)))
  const rows = groupRows(findings, compared.map(({ axes }) => axes))
  return [
    `## ${target.name} (${idOf(target)})`,
    `Variants whose variables mean the same as in Vuetify: ${compared.length - failed.size} of ${compared.length}.`,
    ...(rows.length ? [table(['Place in Figma', 'Variable', 'Wrong', 'Vuetify draws', 'Theme', 'Where', 'Variants'], rows)] : []),
    ...(accepted.length ? [`Accepted, with the reason from the scenario:\n${accepted.join('\n')}`] : []),
  ].join('\n\n')
}

async function main (scenarioName) {
  if (!scenarioName) throw new Error('Usage: node tools/reference/variables.mjs <scenario>, for example VBtn')
  const scenario = await loadScenario(scenarioName)
  const variables = loadVariables()
  const marker = await loadMarkerTheme()
  const targets = scenario.figma.filter(target => target.variablesOf || (target.nodeId && target.pixels !== false))
  const [paints, nodes] = await Promise.all([
    readVuetifyPaints(scenarioName, scenario, marker.themes),
    getNodes([...new Set(targets.map(idOf))]),
  ])
  const names = [...new Set([...variables.byId.values()].map(({ name }) => name))]
  const namers = Object.fromEntries(THEMES.map(theme => [theme, createNamer(names, name => marker.valueOf(name, theme))]))
  const context = { scenario, paints, variables, marker, namers }
  console.log([`# ${scenarioName}: do the variables mean the same as in Vuetify`, ...targets.map(target => targetReport(target, nodes[idOf(target)].document, context))].join('\n\n'))
}

main(process.argv[2]).catch(error => {
  console.error(`variables.mjs: ${error.message}`)
  process.exit(1)
})
