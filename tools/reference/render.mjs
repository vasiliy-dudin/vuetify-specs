import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { expandCases } from './cases.mjs'
import { evaluate, withBrowser } from './chrome.mjs'
import { measureInPage } from './measure-in-page.mjs'
import { PAGE_SCALE, openPage } from './page-session.mjs'
import { loadScenario, outputFolder } from './paths.mjs'
import { saveRendered } from './rendered.mjs'

const THEMES = ['light', 'dark']
// Far enough from the edge to miss the border, close enough to miss the content.
const FILL_INSET = 4

async function renderTheme (send, scenario, cases, folder, theme) {
  await openPage(send, { scenario, cases, file: join(folder, `${theme}.html`), themeName: theme })
  const { data: screenshot } = await send('Page.captureScreenshot', { format: 'png' })
  writeFileSync(join(folder, `${theme}.png`), Buffer.from(screenshot, 'base64'))
  const options = { rootSelector: scenario.rootSelector, textSelector: scenario.textSelector, parts: scenario.parts ?? {}, screenshot, scale: PAGE_SCALE, fillInset: FILL_INSET }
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
