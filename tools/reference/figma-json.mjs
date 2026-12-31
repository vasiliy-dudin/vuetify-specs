import { getNodes } from './figma-rest.mjs'
import { collectIssues } from './figma-issues.mjs'
import { loadVariables } from './figma-variables.mjs'

const SIZE_EPSILON = 0.5
const MODES = ['Light', 'Dark']
const MAX_CHANNEL = 255

const isVisible = item => item.visible !== false
const childrenOf = node => node.children ?? []
const channels = color => [color.r, color.g, color.b].map(value => Math.round(value * MAX_CHANNEL))
const strokeWidth = node => node.individualStrokeWeights?.top ?? node.strokeWeight
const cornerRadius = node => node.rectangleCornerRadii?.[0] ?? node.cornerRadius ?? 0
const boxInside = ({ absoluteBoundingBox: box }, { absoluteBoundingBox: root }) => [box.x - root.x, box.y - root.y, box.width, box.height]

/** Collects the colours of all variants once, by variable or by raw value, as compare.mjs expects them. */
function createPaintTable (variables) {
  const paints = {}
  const describeColor = ({ color, opacity = 1, boundVariables }) => {
    const id = boundVariables?.color?.id
    const variable = variables.byId.get(id)
    const key = id ?? `raw ${JSON.stringify(color)}`
    const raw = { rgb: channels(color), a: color.a ?? 1 }
    // A variable that is not in the table keeps its drawn colour; it is reported as a binding problem.
    paints[key] ??= variable ?? { name: null, modes: Object.fromEntries(MODES.map(mode => [mode, raw])) }
    return { paint: key, opacity }
  }
  const describePaints = (list = []) => list.filter(paint => isVisible(paint) && paint.type === 'SOLID').map(describeColor)
  return { paints, describeColor, describePaints }
}

function describeLayer (node, { describeColor, describePaints }) {
  const shadows = (node.effects ?? []).filter(effect => isVisible(effect) && effect.type === 'DROP_SHADOW')
  return {
    opacity: node.opacity ?? 1,
    radius: cornerRadius(node),
    fills: describePaints(node.fills),
    strokes: describePaints(node.strokes).map(stroke => ({ ...stroke, width: strokeWidth(node) })),
    shadows: shadows.map(shadow => ({
      size: [shadow.offset.x, shadow.offset.y, shadow.radius, shadow.spread ?? 0],
      ...describeColor(shadow),
    })),
  }
}

// Layers as large as the component. A state layer inside the border is smaller by the border.
function coveringChildren (parent, root) {
  const border = 2 * Math.max(...[root, ...childrenOf(root)].map(node => node.strokes?.length ? strokeWidth(node) : 0))
  const { width, height } = root.absoluteBoundingBox
  return childrenOf(parent).filter(child => isVisible(child) && child.type !== 'TEXT' &&
    width - child.absoluteBoundingBox.width < border + SIZE_EPSILON && height - child.absoluteBoundingBox.height < border + SIZE_EPSILON)
}

// The surface is the chain of nested covering layers. Covering layers that lie above it are overlays, such as a state layer.
function surfaceNodes (root) {
  const nodes = [root]
  for (;;) {
    const next = coveringChildren(nodes.at(-1), root)[0]
    if (!next) return nodes
    nodes.push(next)
  }
}

/** Returns the layers from a drawn node up to its parent below the root, for the first drawn node that matches. */
function findDrawnPath (node, matches) {
  for (const child of childrenOf(node)) {
    if (!isVisible(child) || child.opacity === 0) continue
    if (matches(child)) return [child]
    const nested = findDrawnPath(child, matches)
    if (nested) return [...nested, child]
  }
  return null
}

// An icon has no font, so it gets neutral values and only its colour and opacity matter.
function describeFont ({ type, style }) {
  if (type !== 'TEXT') return { letterSpacing: { unit: 'PIXELS', value: 0 }, lineHeight: { unit: 'AUTO' } }
  const lineHeights = {
    'FONT_SIZE_%': { unit: 'PERCENT', value: style.lineHeightPercentFontSize },
    PIXELS: { unit: 'PIXELS', value: style.lineHeightPx },
  }
  return {
    fontFamily: style.fontFamily,
    fontSize: style.fontSize,
    fontWeight: style.fontWeight,
    letterSpacing: { unit: 'PIXELS', value: style.letterSpacing ?? 0 },
    lineHeight: lineHeights[style.lineHeightUnit] ?? { unit: 'AUTO' },
  }
}

// A shape without a fill is a line, such as the wave of a progress bar, not an icon.
// A boolean operation is drawn with its own fill, not with the fills of its children, so it comes before a vector.
function describeText (root, container, { describePaints }) {
  const path = ['TEXT', 'BOOLEAN_OPERATION', 'VECTOR'].map(type => findDrawnPath(root, node => node.type === type && describePaints(node.fills).length > 0)).find(Boolean)
  if (!path) return null
  const [text] = path
  const [left, top, , height] = boxInside(text, root)
  const containerIndex = path.indexOf(container)
  const ownPath = containerIndex < 0 ? path : path.slice(0, containerIndex)
  return {
    left,
    centerY: top + height / 2,
    ...describeFont(text),
    opacity: ownPath.reduce((opacity, node) => opacity * (node.opacity ?? 1), 1),
    fills: describePaints(text.fills),
  }
}

function describeParts (root, partNames) {
  return Object.fromEntries(partNames.map(name => {
    const path = findDrawnPath(root, node => node.name === name)
    return [name, path ? boxInside(path[0], root) : null]
  }))
}

/** Returns the variant properties of a component or an instance. */
export function variantAxes (node) {
  if (node.type === 'INSTANCE') {
    const properties = Object.entries(node.componentProperties ?? {}).filter(([, property]) => property.type === 'VARIANT')
    return Object.fromEntries(properties.map(([name, property]) => [name, property.value]))
  }
  return node.name.includes('=') ? Object.fromEntries(node.name.split(', ').map(pair => pair.split('='))) : {}
}

function describeVariant (variant, partNames, paintTable) {
  const surface = surfaceNodes(variant)
  const [rootLayer, ...innerLayers] = surface.map(node => describeLayer(node, paintTable))
  const overlays = coveringChildren(variant, variant).slice(1).map(node => describeLayer(node, paintTable))
  const { width, height } = variant.absoluteBoundingBox
  return {
    axes: variantAxes(variant),
    width,
    height,
    layers: [{ ...rootLayer, overlays }, ...innerLayers],
    text: describeText(variant, surface.at(-1), paintTable),
    parts: describeParts(variant, partNames),
  }
}

/** Converts REST node trees to the measurement format of figma-measure.js. partNames are Figma layer names. */
export function measureNodes (nodes, partNames, variables) {
  const paintTable = createPaintTable(variables)
  const sets = Object.entries(nodes).map(([nodeId, { document, styles }]) => {
    const variants = ['COMPONENT_SET', 'FRAME'].includes(document.type) ? document.children : [document]
    return {
      nodeId,
      name: document.name,
      issues: collectIssues(document, variants, variables, styles),
      variants: variants.map(variant => describeVariant(variant, partNames, paintTable)),
    }
  })
  return { paints: paintTable.paints, sets }
}

/** Reads component sets, or frames of instances, from Figma through REST and measures them. */
export async function readFigma (nodeIds, partNames) {
  const variables = loadVariables()
  return measureNodes(await getNodes(nodeIds), partNames, variables)
}
