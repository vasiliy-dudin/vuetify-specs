import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { caseKey, toScenarioAxes } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { downloadImages, getNodes } from './figma-rest.mjs'
import { readVariants } from './figma-variants.mjs'
import { loadScenario, outputFolder } from './paths.mjs'
import { comparePixelsInPage } from './pixels-in-page.mjs'

const THEMES = ['light', 'dark']
// Same device scale as render.mjs, so both images have the same pixels.
const SCALE = 2
// Colour difference in 0–255; sizes in device pixels. Chrome and Figma smooth edges differently, which leaves
// small groups of weak differences along edges (up to 6 pixels and 47 on Button NEW and Chip NEW, 2026-12-27).
// A case differs when touching differing pixels form a larger group, or when any pixel differs strongly:
// a missing line, a dot or a square corner reach 127 and more.
const PIXEL_OPTIONS = { scale: SCALE, tolerance: 16, maskMargin: 2, shift: 1, allowedCluster: 8, strongDifference: 96 }
const MAX_PICTURES = 30
const SUMMARY_ROWS = 10
// Cases are compared in parts, so that each browser command stays short and the progress is visible.
const JOBS_PER_PART = 40
// A normal run takes a few minutes; past this limit the run stops and names the stage it was in.
const MAX_RUN_MS = 10 * 60_000
const startedAt = Date.now()
let stage = 'start'

/** Prints the stage and the time since the start, so a slow or stuck stage is visible. */
function progress (message) {
  stage = message
  console.error(`[${((Date.now() - startedAt) / 1000).toFixed(0)} s] ${message}`)
}

/** Node IDs to read for each theme of a target: the component set for Light, or frames of instances. */
function themeSources (target) {
  return { light: target.frames?.light ?? target.nodeId, dark: target.frames?.dark }
}

function readVuetify (folder) {
  const file = join(folder, 'vuetify.json')
  if (!existsSync(file)) throw new Error(`No ${file}. Run render.mjs for this scenario first.`)
  const measured = JSON.parse(readFileSync(file, 'utf8'))
  if (measured.light[0].pageLeft === undefined) throw new Error('vuetify.json has no positions: run render.mjs again.')
  return Object.fromEntries(Object.entries(measured).map(([theme, cases]) => [theme, new Map(cases.map(item => [item.key, item]))]))
}

// Parts that move in Vuetify, such as a spinning loader, differ in every screenshot, so they are masked like texts.
const maskedParts = scenario => scenario.animatedParts ?? []

/** Pairs each Figma variant with its Vuetify case. */
function pairVariants (scenario, target, theme, variants, vuetify) {
  return variants.flatMap(variant => {
    const axes = toScenarioAxes(variant.properties, target.axes)
    if (!axes) return []
    const caseAxes = { ...scenario.defaults, ...axes, ...target.fixedAxes }
    const measured = vuetify[theme].get(caseKey(caseAxes))
    return measured ? [{ scenario, target, theme, variant, measured, label: caseKey({ ...axes, ...target.fixedAxes }) }] : []
  })
}

function toJob (pair, index) {
  const { scenario, variant, measured, theme } = pair
  const partBoxes = maskedParts(scenario).map(part => measured.parts?.[part]).filter(Boolean)
  return {
    key: index,
    surface: measured.surface,
    withPicture: true,
    vuetify: { image: theme, rect: [measured.pageLeft, measured.pageTop, measured.width, measured.height], textBoxes: [measured.text?.box, ...partBoxes].filter(Boolean) },
    figma: {
      image: variant.id,
      offset: [variant.box.x - variant.renderBox.x, variant.box.y - variant.renderBox.y],
      width: variant.box.width,
      height: variant.box.height,
      textBoxes: variant.maskBoxes,
    },
  }
}

const dataUrl = path => `data:image/png;base64,${readFileSync(path).toString('base64')}`

async function collectPairs (scenario, vuetify) {
  // A base without colours of its own is compared by compare.mjs only, so it sets pixels: false.
  const targets = scenario.figma.filter(target => target.pixels !== false)
  const sources = targets.flatMap(target => Object.entries(themeSources(target))
    .filter(([, id]) => id).map(([theme, id]) => ({ target, theme, id })))
  if (!sources.length) throw new Error('No target of the scenario has a nodeId or frames.')
  const nodes = await getNodes([...new Set(sources.map(source => source.id))])
  const pairs = sources.flatMap(({ target, theme, id }) => pairVariants(scenario, target, theme, readVariants(nodes[id], maskedParts(scenario).map(part => target.parts?.[part]).filter(Boolean)), vuetify))
  const unchecked = targets.flatMap(target => THEMES.filter(theme => !themeSources(target)[theme]).map(theme => `${target.name}, ${theme}`))
  return { pairs, unchecked }
}

async function compareAll (folder, pairs) {
  const imageFolder = join(folder, 'figma')
  mkdirSync(imageFolder, { recursive: true })
  const ids = [...new Set(pairs.map(pair => pair.variant.id))]
  progress(`rendering and downloading ${ids.length} Figma images`)
  const imagePaths = await downloadImages(ids, SCALE, id => join(imageFolder, `${id.replace(/[:;]/g, '-')}.png`))
  const jobs = pairs.map(toJob)
  return withBrowser(async send => {
    const results = []
    for (let start = 0; start < jobs.length; start += JOBS_PER_PART) {
      progress(`comparing cases ${start + 1}–${Math.min(start + JOBS_PER_PART, jobs.length)} of ${jobs.length}`)
      const part = jobs.slice(start, start + JOBS_PER_PART)
      const sources = Object.fromEntries([
        ...[...new Set(part.map(job => job.vuetify.image))].map(theme => [theme, dataUrl(join(folder, `${theme}.png`))]),
        ...part.map(job => [job.figma.image, dataUrl(imagePaths[job.figma.image])]),
      ])
      results.push(...await evaluate(send, `(${comparePixelsInPage})(${JSON.stringify({ ...PIXEL_OPTIONS, sources, jobs: part })})`))
    }
    return results
  })
}

function savePictures (folder, pairs, results) {
  const pictureFolder = join(folder, 'pixels')
  rmSync(pictureFolder, { recursive: true, force: true })
  mkdirSync(pictureFolder, { recursive: true })
  const failed = results.filter(result => !result.isSame).sort((first, second) => second.cluster - first.cluster || second.count - first.count)
  return failed.map((result, rank) => {
    const pair = pairs[result.key]
    const file = rank < MAX_PICTURES && result.picture ? join(pictureFolder, `${rank + 1}.png`) : null
    if (file) writeFileSync(file, Buffer.from(result.picture, 'base64'))
    return { ...result, set: pair.target.name, theme: pair.theme, label: pair.label, file }
  })
}

function summary (scenarioName, pairs, results, failures, unchecked) {
  const groups = new Map()
  pairs.forEach((pair, index) => {
    const name = `${pair.target.name}, ${pair.theme}`
    const group = groups.get(name) ?? { total: 0, same: 0 }
    group.total++
    if (results[index].isSame) group.same++
    groups.set(name, group)
  })
  const row = failure => `| ${failure.set} | ${failure.theme} | ${failure.label} | ${failure.cluster} | ${failure.count} | ${failure.largest} | ${failure.file ?? ''} |`
  return [
    `# ${scenarioName}: pixels of Vuetify and Figma`,
    ...[...groups].map(([name, group]) => `- ${name}: ${group.same} of ${group.total} without differences`),
    ...unchecked.map(name => `- ${name}: not checked, the scenario has no node for it`),
    failures.length ? '\n| Set | Theme | Variant | Largest group | Differing pixels | Largest difference | Picture |\n|---|---|---|---|---|---|---|' : '',
    ...failures.map(row),
  ].filter(Boolean)
}

async function main (scenarioName) {
  if (!scenarioName) throw new Error('Usage: node tools/reference/pixels.mjs <scenario>, after render.mjs')
  const scenario = await loadScenario(scenarioName)
  const folder = outputFolder(scenarioName)
  const vuetify = readVuetify(folder)
  progress('reading the Figma nodes')
  const { pairs, unchecked } = await collectPairs(scenario, vuetify)
  if (!pairs.length) throw new Error('No Figma variant matched a case of the scenario: check the axes of its targets.')
  const results = await compareAll(folder, pairs)
  progress('writing the report')
  const failures = savePictures(folder, pairs, results)
  const lines = summary(scenarioName, pairs, results, failures, unchecked)
  writeFileSync(join(folder, 'pixels.md'), lines.join('\n') + '\n')
  const shown = lines.length - Math.max(0, failures.length - SUMMARY_ROWS)
  console.log(lines.slice(0, shown).join('\n'))
  if (failures.length > SUMMARY_ROWS) console.log(`… ${failures.length - SUMMARY_ROWS} more in ${join(folder, 'pixels.md')}`)
}

setTimeout(() => {
  console.error(`pixels.mjs: stopped after ${MAX_RUN_MS / 60_000} minutes at the stage "${stage}".`)
  process.exit(1)
}, MAX_RUN_MS).unref()

main(process.argv[2]).catch(error => {
  console.error(`pixels.mjs: ${error.message}`)
  process.exit(1)
})
