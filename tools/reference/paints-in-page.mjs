/**
 * Runs inside the page, so it must not use anything from outside its own body.
 * Lists every colour that a case draws: text and icons (content), backgrounds (area), borders and strokes (line).
 */
export function collectPaintsInPage ({ rootSelector }) {
  const COLOR = /(?:rgba?|color)\([^()]*\)/g
  const SIDES = ['Top', 'Right', 'Bottom', 'Left']
  const SHAPES = 'circle, path, line, rect, ellipse, polyline, polygon'

  const colorsIn = text => text.match(COLOR) ?? []
  const isDrawnPseudo = style => style.content !== 'none' && style.content !== 'normal' && style.display !== 'none' && !/^matrix\(0,/.test(style.transform)
  const hasText = node => Boolean(node.value) || [...node.childNodes].some(child => child.nodeType === Node.TEXT_NODE && child.textContent.trim())

  const boxPaints = style => {
    const drawnSides = SIDES.filter(side => parseFloat(style[`border${side}Width`]) && !['none', 'hidden'].includes(style[`border${side}Style`]))
    const borderImage = colorsIn(style.borderImageSource)
    const lines = borderImage.length ? borderImage : drawnSides.map(side => style[`border${side}Color`])
    return [
      ...[style.backgroundColor, ...colorsIn(style.backgroundImage)].map(color => ({ kind: 'area', color })),
      ...(drawnSides.length ? lines.map(color => ({ kind: 'line', color })) : []),
    ]
  }
  const pseudoPaints = (node, name) => {
    const style = getComputedStyle(node, name)
    if (!isDrawnPseudo(style)) return []
    const isGlyph = !['""', '" "'].includes(style.content)
    const paints = [...boxPaints(style), ...(isGlyph ? [{ kind: 'content', color: style.color }] : [])]
    return paints.map(paint => ({ ...paint, opacity: Number(style.opacity), source: name }))
  }
  // A placeholder has no box or text node of its own; Vuetify hides it with opacity 0 while the label covers it.
  const placeholderPaints = node => {
    if (!node.placeholder || node.value) return []
    const style = getComputedStyle(node, '::placeholder')
    return [{ kind: 'content', color: style.color, opacity: Number(style.opacity), source: '::placeholder' }]
  }
  const shapePaints = (node, style) => [['line', style.stroke], ['content', style.fill]].filter(([, color]) => color !== 'none').map(([kind, color]) => ({ kind, color }))
  const elementPaints = (node, style) => {
    const { width, height } = node.getBoundingClientRect()
    if (style.visibility === 'hidden' || (!width && !height)) return []
    if (node.matches(SHAPES)) return shapePaints(node, style)
    const boxes = width && height ? boxPaints(style) : boxPaints(style).filter(paint => paint.kind === 'line')
    return [...boxes, ...(hasText(node) ? [{ kind: 'content', color: style.color }] : []), ...placeholderPaints(node), ...pseudoPaints(node, '::before'), ...pseudoPaints(node, '::after')]
  }

  const collect = (node, parentOpacity) => {
    const style = getComputedStyle(node)
    if (style.display === 'none') return []
    const opacity = parentOpacity * Number(style.opacity)
    const name = node.classList?.[0] ? `.${node.classList[0]}` : node.localName
    const own = elementPaints(node, style).map(paint => ({ kind: paint.kind, color: paint.color, opacity: opacity * (paint.opacity ?? 1), source: name + (paint.source ?? '') }))
    return [...own, ...[...node.children].flatMap(child => collect(child, opacity))]
  }
  return Object.fromEntries([...document.querySelectorAll('[data-case]')].map(cell =>
    [cell.dataset.case, collect(rootSelector ? cell.querySelector(rootSelector) : cell.firstElementChild, 1)]))
}
