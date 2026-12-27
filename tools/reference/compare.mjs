import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caseKey } from './cases.mjs'
import { findDifferences } from './differences.mjs'
import { figmaValues } from './figma-values.mjs'
import { loadScenario, outputFolder } from './paths.mjs'
import { setReport } from './report.mjs'
import { vuetifyValues } from './vuetify-values.mjs'

const FIGMA_MODES = { light: 'Light', dark: 'Dark' }

/** Translates Figma variant properties to scenario axes. Returns null when a value has no Vuetify counterpart. */
function toScenarioAxes (variantAxes, mapping) {
  const axes = {}
  for (const [property, value] of Object.entries(variantAxes)) {
    const { axis, values } = mapping[property] ?? {}
    const translated = values ? values[value] : value
    if (!axis || translated === undefined) return null
    axes[axis] = translated
  }
  return axes
}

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

function compareSet (scenario, target, figmaSet, paints, vuetify) {
  const known = []
  const unknown = []
  const results = []
  for (const variant of figmaSet.variants) {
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

function readVuetify (folder) {
  const measured = JSON.parse(readFileSync(join(folder, 'vuetify.json'), 'utf8'))
  return Object.fromEntries(Object.entries(measured).map(([theme, cases]) => [theme, new Map(cases.map(item => [item.key, item]))]))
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

async function main (scenarioName, figmaFile) {
  if (!figmaFile) throw new Error('Usage: node tools/reference/compare.mjs <scenario> <file with the output of figma-measure.js>')
  const scenario = await loadScenario(scenarioName)
  const folder = outputFolder(scenarioName)
  const vuetify = readVuetify(folder)
  const figma = unpackFigma(JSON.parse(readFileSync(figmaFile, 'utf8')))
  const reports = scenario.figma.flatMap(target => {
    const figmaSet = figma.sets.find(set => target.nodeId ? set.nodeId === target.nodeId : set.name === target.name)
    return figmaSet ? [setReport(compareSet(scenario, target, figmaSet, figma.paints, vuetify))] : []
  })
  if (!reports.length) throw new Error('None of the component sets of the scenario is in the Figma file output.')
  const report = [`# ${scenarioName}: Vuetify and Figma`, ...reports].join('\n\n')
  writeFileSync(join(folder, 'report.md'), report + '\n')
  console.log(report)
}

main(...process.argv.slice(2)).catch(error => {
  console.error(error.message)
  process.exit(1)
})
