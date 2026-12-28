import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { caseKey, expandCases } from './cases.mjs'
import { evaluate } from './chrome.mjs'
import { readLooksInPage } from './look-in-page.mjs'
import { openPage } from './page-session.mjs'

const THEME = 'light'
const BASE_STATE = 'default'

const merge = (first, second) => ({
  props: { ...first.props, ...second.props },
  pseudo: [...new Set([...(first.pseudo ?? []), ...(second.pseudo ?? [])])],
})

const POINTER_STATES = ['hover', 'active']

/** Vuetify gives a disabled component no focus, so such a pair does not exist. */
const isDisabledFocus = ({ props, pseudo }) => Boolean(props.disabled && (props.focused || pseudo.some(name => name.startsWith('focus'))))

/** Returns the pairs that can exist and are not one of the drawn states already, such as error-focus with focus. */
function pairsOf (states) {
  const names = Object.keys(states).filter(name => name !== BASE_STATE)
  const propsOf = state => JSON.stringify(Object.entries({ ...state.props, hideDetails: undefined }).filter(([, value]) => value !== undefined).sort())
  const isSame = (first, second) => propsOf(first) === propsOf(second) && String(first.pseudo ?? '') === String(second.pseudo ?? '')
  return names.flatMap((first, index) => names.slice(index + 1).map(second => ({ name: `${first}+${second}`, state: merge(states[first], states[second]) })))
    .filter(({ state }) => !isDisabledFocus(state) && !names.some(name => isSame(states[name], state)))
}

/** Returns a scenario with every state and every pair of states, in each variant and with each content that the state cases of the scenario draw. */
function pairScenario (scenario, pairs) {
  const axesOfCases = expandCases(scenario).map(({ axes }) => axes)
  const valuesOf = axis => [...new Set(axesOfCases.map(axes => axes[axis]))]
  const matrix = Object.fromEntries(['variant', 'value'].filter(axis => axis in scenario.defaults).map(axis => [axis, valuesOf(axis)]))
  const states = { ...scenario.states, ...Object.fromEntries(pairs.map(({ name, state }) => [name, state])) }
  return { ...scenario, states, matrices: [{ ...matrix, state: Object.keys(states) }] }
}

/**
 * Finds the pairs of states that look like none of the drawn states, such as a field with an error that is in focus.
 * Returns the item for the report, and the variants where it is so.
 */
export async function findNewPairs (send, { name, scenario }) {
  const pairs = pairsOf(scenario.states)
  if (!pairs.length) return []
  const all = pairScenario(scenario, pairs)
  const cases = expandCases(all)
  await openPage(send, { scenario: all, cases, file: join(tmpdir(), `state-pairs-${name}.html`), themeName: THEME })
  const looks = await evaluate(send, `(${readLooksInPage})(${JSON.stringify({ stateSelector: scenario.stateSelector ?? scenario.rootSelector })})`)
  const isNew = (axes, pair) => {
    const { look, isOutOfReach } = looks[caseKey({ ...axes, state: pair })]
    const needsPointer = all.states[pair].pseudo.some(name => POINTER_STATES.includes(name))
    return !(isOutOfReach && needsPointer) && !Object.keys(scenario.states).some(state => looks[caseKey({ ...axes, state })].look === look)
  }
  return pairs.flatMap(({ name: pair }) => {
    const found = cases.filter(({ axes }) => axes.state === pair && isNew(axes, pair))
    if (!found.length) return []
    return [{ item: `state:${pair}`, variants: [...new Set(found.map(({ axes }) => axes.variant ?? 'all'))] }]
  })
}
