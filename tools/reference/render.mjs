import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandCases } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { measureInPage } from './measure-in-page.mjs'
import { buildPage } from './page-template.mjs'
import { fileUrl, loadScenario, outputFolder } from './paths.mjs'
import { saveRendered } from './rendered.mjs'

const THEMES = ['light', 'dark']
const PAGE_WIDTH = 1280
const SCALE = 2
// Far enough from the edge to miss the border, close enough to miss the content.
const FILL_INSET = 4
const PAGE_READY = `(async () => {
  while (!document.querySelector('[data-case] > *')) await new Promise(requestAnimationFrame)
  await document.fonts.ready
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  return Math.ceil(document.querySelector('.cases').getBoundingClientRect().height)
})()`

async function setViewport (send, height) {
  await send('Emulation.setDeviceMetricsOverride', { width: PAGE_WIDTH, height, deviceScaleFactor: SCALE, mobile: false })
}

async function forceStates (send, scenario, cases) {
  await send('DOM.enable')
  await send('CSS.enable')
  const { root } = await send('DOM.getDocument', { depth: 0 })
  for (const { key, axes } of cases) {
    const forcedPseudoClasses = scenario.states[axes.state].pseudo
    if (!forcedPseudoClasses) continue
    const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector: `[data-case="${key}"] ${scenario.stateSelector ?? scenario.rootSelector ?? '> *'}` })
    await send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses })
  }
}

async function renderTheme (send, scenario, cases, folder, theme) {
  const page = join(folder, `${theme}.html`)
  writeFileSync(page, await buildPage(scenario, cases, theme))
  await setViewport(send, 900)
  await send('Page.navigate', { url: fileUrl(page) })
  await setViewport(send, await evaluate(send, PAGE_READY))
  await forceStates(send, scenario, cases)
  const { data: screenshot } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(folder, `${theme}.png`), Buffer.from(screenshot, 'base64'))
  const options = { rootSelector: scenario.rootSelector, textSelector: scenario.textSelector, parts: scenario.parts ?? {}, screenshot, scale: SCALE, fillInset: FILL_INSET }
  return evaluate(send, `(${measureInPage})(${JSON.stringify(options)})`)
}

async function main (scenarioName) {
  if (!scenarioName) throw new Error('Usage: node tools/reference/render.mjs <scenario>, for example VBtn')
  const scenario = await loadScenario(scenarioName)
  const cases = expandCases(scenario)
  const folder = outputFolder(scenarioName)
  mkdirSync(folder, { recursive: true })
  const measured = await withBrowser(async send => {
    const themes = {}
    for (const theme of THEMES) themes[theme] = await renderTheme(send, scenario, cases, folder, theme)
    return themes
  })
  saveRendered(scenarioName, measured)
  console.log(`${scenarioName}: ${cases.length} cases in ${THEMES.length} themes → ${folder}`)
}

main(process.argv[2]).catch(error => {
  console.error(error.message)
  process.exit(1)
})
