/**
 * Runs inside the page, so it must not use anything from outside its own body.
 * Returns the look of every case as one text: the visible styles of its elements, without texts, places and sizes.
 * Sizes are left out because the line of messages, which is no part of a state, changes them. A case is out of reach when the
 * browser sends no pointer events to it, such as a disabled button: it has no hover.
 */
export function readLooksInPage ({ stateSelector }) {
  const PROPERTIES = [
    'color', 'backgroundColor', 'backgroundImage', 'opacity', 'boxShadow', 'fontSize', 'fontWeight', 'textDecorationLine', 'filter',
    'borderTopWidth', 'borderBottomWidth', 'borderTopColor', 'borderBottomColor', 'borderTopStyle', 'borderBottomStyle', 'borderTopLeftRadius', 'transform',
  ]
  const PSEUDO_ELEMENTS = [null, '::before', '::after']
  const SIDES = ['Top', 'Right', 'Bottom', 'Left']
  const TRANSPARENT = 'rgba(0, 0, 0, 0)'

  const isHidden = style => style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0'
  const drawsBox = style => style.backgroundColor !== TRANSPARENT || style.backgroundImage !== 'none' || style.boxShadow !== 'none' || SIDES.some(side => parseFloat(style[`border${side}Width`]))
  const isEmpty = (node, pseudo, style) => (pseudo ? ['none', '""'].includes(style.content) : !node.childNodes.length && !node.value) && !(node instanceof SVGElement) && !drawsBox(style)
  // An idle loader stays in the page as a bar without height, and a hidden parent hides everything in it.
  const isShown = (node, cell) => {
    for (let current = node; current !== cell; current = current.parentElement) {
      const style = getComputedStyle(current)
      if (isHidden(style) || (style.overflow === 'hidden' && !current.getBoundingClientRect().height)) return false
    }
    return true
  }
  const styleOf = (node, pseudo) => {
    const style = getComputedStyle(node, pseudo)
    if (isHidden(style) || isEmpty(node, pseudo, style)) return ''
    return PROPERTIES.map(name => style[name]).join(';')
  }
  // The message under a field is a text of the case, not a look of the state.
  const isMessage = node => node.closest('.v-input__details')

  return Object.fromEntries([...document.querySelectorAll('[data-case]')].map(cell => {
    const nodes = [...cell.querySelectorAll('*')].filter(node => !isMessage(node) && node.getClientRects().length && isShown(node, cell))
    const target = stateSelector ? cell.querySelector(stateSelector) : cell.firstElementChild
    const look = nodes.map(node => `${node.classList[0] ?? node.localName}{${PSEUDO_ELEMENTS.map(pseudo => styleOf(node, pseudo)).join('|')}}`).join('\n')
    return [cell.dataset.case, { look, isOutOfReach: getComputedStyle(target).pointerEvents === 'none' }]
  }))
}
