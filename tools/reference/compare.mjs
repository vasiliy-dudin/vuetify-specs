import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caseKey, toScenarioAxes } from './cases.mjs'
import { findDifferences } from './differences.mjs'
import { readFigma } from './figma-json.mjs'
import { figmaValues } from './figma-values.mjs'
import { loadScenario, outputFolder } from './paths.mjs'
import { readRendered } from './rendered.mjs'
import { setReport } from './report.mjs'
import { vuetifyValues } from './vuetify-values.mjs'

const FIGMA_MODES = { light: 'Light', dark: 'Dark' }
const NODE_ID = /^\d+:\d+$/

/** Lists axis values, then single combinations, that exist in the matrix and not in Figma. */
function findMissing (matrix, foundAxes) {
  const missing = []
  const present = {}
  for (const [axis, values] of Object.entries(matrix)) {
    const found = new Set(foundAxes.map(axes => axes[axis]))
    const absent = values.filter(value => !found.has(value))
    present[axis] = values.filter(value => found.has(value))
    if (absent.length) missing.push(`${axis}: ${absent.join(', ')}`)
  }
  const expected = Object.values(present).reduce((count, values) => count * values.length, 1)
  if (foundAxes.length < expected) missing.push(`${expected - foundAxes.length} combinations of the existing values`)
  return missing
}

// A target may take only some variants of a set, such as one value of Extended; the others belong to another target.
const belongsToTarget = (variantAxes, target) => Object.entries(target.variants ?? {}).every(([property, value]) => variantAxes[property] === value)

function compareSet (scenario, target, figmaSet, paints, vuetify) {
  const known = []
  const unknown = []
  const results = []
  for (const variant of figmaSet.variants.filter(item => belongsToTarget(item.axes, target))) {
    const axes = toScenarioAxes(variant.axes, target.axes)
    if (!axes) {
      unknown.push(caseKey(variant.axes))
      continue
    }
    Object.assign(axes, target.fixedAxes)
    known.push(axes)
    for (const [theme, mode] of Object.entries(FIGMA_MODES)) {
      const measured = vuetify[theme].get(caseKey({ ...scenario.defaults, ...axes }))
      const differences = findDifferences(vuetifyValues(measured), figmaValues(variant, paints, mode, measured.surface), target)
      results.push({ theme, axes, differences })
    }
  }
  return { ...target, results, unknown, issues: figmaSet.issues, missing: findMissing(scenario.matrices[target.matrix], known) }
}

/** Restores the variants that figma-measure.js packed. */
function unpackFigma ({ paints, pool, sets }) {
  const unpackVariant = axisNames => ([values, width, height, layers, text, parts]) => {
    const axisValues = values.split('|')
    const axes = Object.fromEntries(axisNames.map((name, index) => [name, axisValues[index]]))
    return { axes, width, height, layers: layers.map(index => pool[index]), text: pool[text], parts: pool[parts] }
  }
  return { paints, sets: sets.map(set => ({ ...set, variants: set.variants.map(unpackVariant(set.axisNames)) })) }
}

// A target left out of the Figma output must show in the report, or a reader takes the report for a full check.
/** Returns the report section that names the targets without a measurement, or null when all were measured. */
function unmeasuredSection (targets) {
  if (!targets.length) return null
  const lines = targets.map(target => `- ${target.name}: ${target.nodeId ? `set \`${target.nodeId}\`, not in the output` : 'frame of instances, not in the output'}`)
  return ['## Not measured', '', `${targets.length} of the scenario's targets are not in the Figma output, so they are not checked:`, '', ...lines].join('\n')
}

/** Reads the sets of the scenario and the given frames through REST, or a saved output of figma-measure.js. */
async function loadFigma (scenario, source) {
  if (source.length && !source.every(item => NODE_ID.test(item))) return unpackFigma(JSON.parse(readFileSync(source[0], 'utf8')))
  const setIds = scenario.figma.map(target => target.nodeId).filter(Boolean)
  const partNames = scenario.figma.flatMap(target => Object.values(target.parts ?? {}))
  return readFigma([...new Set([...setIds, ...source])], [...new Set(partNames)])
}

async function main (scenarioName, ...source) {
  if (!scenarioName) throw new Error('Usage: node tools/reference/compare.mjs <scenario> [IDs of frames with instances | file with the output of figma-measure.js]')
  const scenario = await loadScenario(scenarioName)
  const folder = outputFolder(scenarioName)
  const vuetify = readRendered(scenarioName)
  const figma = await loadFigma(scenario, source)
  const findSet = target => figma.sets.find(set => target.nodeId ? set.nodeId === target.nodeId : set.name === target.name)
  const measured = scenario.figma.filter(findSet)
  const unmeasured = scenario.figma.filter(target => !findSet(target))
  if (!measured.length) throw new Error('None of the component sets of the scenario is in the Figma file output.')
  const reports = measured.map(target => setReport(compareSet(scenario, target, findSet(target), figma.paints, vuetify)))
  if (unmeasured.length) console.error(`Not measured: ${unmeasured.map(target => target.name).join('; ')}`)
  const report = [`# ${scenarioName}: Vuetify and Figma`, ...reports, unmeasuredSection(unmeasured)].filter(Boolean).join('\n\n')
  writeFileSync(join(folder, 'report.md'), report + '\n')
  console.log(report)
}

main(...process.argv.slice(2)).catch(error => {
  console.error(error.message)
  // process.exit during a network request crashes Node on Windows.
  process.exitCode = 1
})
