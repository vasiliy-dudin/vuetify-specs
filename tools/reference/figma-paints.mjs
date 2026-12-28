const CONTENT_TYPES = ['TEXT', 'BOOLEAN_OPERATION', 'VECTOR']

const isVisible = item => item.visible !== false
// Vuetify draws the circle of a loader as a stroke, Figma as a filled arc with a hole.
const isRing = node => node.type === 'ELLIPSE' && (node.arcData?.innerRadius ?? 0) > 0
const strokeWidths = node => node.individualStrokeWeights ? Object.values(node.individualStrokeWeights) : [node.strokeWeight ?? 0]

/**
 * Lists every colour that a Figma node draws, with the ID of its variable, in the kinds of paints-in-page.mjs.
 * shownLayers are names of layers that a switch hides by default, such as Focus, and that count as visible here.
 */
export function collectFigmaPaints (root, shownLayers = []) {
  const collect = (node, parentLayers) => {
    if ((!isVisible(node) && !shownLayers.includes(node.name)) || node.isMask || node.opacity === 0) return []
    const layers = [...parentLayers, { opacity: node.opacity ?? 1, variable: node.boundVariables?.opacity?.id }]
    const fillKind = CONTENT_TYPES.includes(node.type) ? 'content' : isRing(node) ? 'line' : 'area'
    const describe = (paints, kind) => (paints ?? []).filter(paint => isVisible(paint) && paint.type === 'SOLID')
      .map(paint => ({ kind, variable: paint.boundVariables?.color?.id, layers, layer: node.name }))
    const strokes = strokeWidths(node).some(Boolean) ? describe(node.strokes, 'line') : []
    // The parts of a boolean operation are drawn with its fill, not with their own.
    const children = node.type === 'BOOLEAN_OPERATION' ? [] : node.children ?? []
    return [...describe(node.fills, fillKind), ...strokes, ...children.flatMap(child => collect(child, layers))]
  }
  return collect(root, [])
}
