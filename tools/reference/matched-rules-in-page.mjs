/**
 * Runs inside the page, so it must not use anything from outside its own body.
 * Returns the indexes of the CSS rules that style a visible element of at least one case, or hide an element of one.
 */
export function findMatchedRules ({ rules, pseudoByCase }) {
  const STATE = /^:(hover|focus-visible|focus-within|focus|active)$/
  const PSEUDO_ELEMENT = /^(::[\w-]+(\(.*\))?|:(before|after|first-line|first-letter))$/

  // States are forced only in the screenshot and pseudo-elements are no elements, so both are cut from the selector.
  const splitSelector = selector => {
    const states = []
    let plain = ''
    for (const [token] of selector.matchAll(/::?[\w-]+(\((?:[^()]|\([^()]*\))*\))?|[^:]+/g)) {
      const state = token.match(STATE)?.[1]
      if (state) states.push(state)
      if (!state && !PSEUDO_ELEMENT.test(token)) plain += token
      else if (!plain || /[\s>+~]$/.test(plain)) plain += '*'
    }
    return { states, plain }
  }
  const isOn = ({ name, params }) => {
    if (name === 'supports') return CSS.supports(params)
    // A container query cannot be asked from a script; count its rule as drawn only when the condition is met by the page.
    return name === 'media' ? matchMedia(params).matches : false
  }

  const cells = [...document.querySelectorAll('[data-case]')]
  return rules.flatMap(({ selector, atRules, hides }, index) => {
    if (!atRules.every(isOn)) return []
    const { states, plain } = splitSelector(selector)
    const isDrawn = cells.some(cell => {
      const pseudo = pseudoByCase[cell.dataset.case] ?? []
      return states.every(state => pseudo.includes(state)) && [...cell.querySelectorAll(plain)].some(element => hides || element.getClientRects().length)
    })
    return isDrawn ? [index] : []
  })
}
