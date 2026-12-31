import { writeFileSync } from 'node:fs'
import { evaluate } from './chrome.mjs'
import { buildPage } from './page-template.mjs'
import { fileUrl } from './paths.mjs'

export const PAGE_SCALE = 2
const PAGE_WIDTH = 1280
const FIRST_HEIGHT = 900
const PAGE_READY = `(async () => {
  while (!document.querySelector('[data-case] > *')) await new Promise(requestAnimationFrame)
  await document.fonts.ready
  await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
  return Math.ceil(document.querySelector('.cases').getBoundingClientRect().height)
})()`

async function setViewport (send, height) {
  await send('Emulation.setDeviceMetricsOverride', { width: PAGE_WIDTH, height, deviceScaleFactor: PAGE_SCALE, mobile: false })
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

/** Writes the page of a scenario to a file and opens it with the states of its cases on. Without themes the design tokens give them. */
export async function openPage (send, { scenario, cases, file, themeName, themes }) {
  writeFileSync(file, await buildPage(scenario, cases, themeName, themes))
  await setViewport(send, FIRST_HEIGHT)
  // Movement that a script draws ignores the frozen CSS animations; Vuetify stops it when the system asks for less motion.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: scenario.reducedMotion ? 'reduce' : '' }] })
  await send('Page.navigate', { url: fileUrl(file) })
  await setViewport(send, await evaluate(send, PAGE_READY))
  await forceStates(send, scenario, cases)
}
