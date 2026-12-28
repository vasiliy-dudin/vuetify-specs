// Read-only script for the Figma tool use_figma. Replace NODE_IDS with component sets of one page,
// or with frames that hold instances, and PART_NAMES with the layer names from "parts" of the scenario.
// It returns the raw layers of every variant; compare.mjs does the colour maths.
const NODE_IDS = ['__NODE_ID__']
const PART_NAMES = []
const MODES = ['Light', 'Dark']
const SIZE_EPSILON = 0.5

let page = await figma.getNodeByIdAsync(NODE_IDS[0])
while (page.type !== 'PAGE') page = page.parent
await figma.setCurrentPageAsync(page)

const localVariables = new Map((await figma.variables.getLocalVariablesAsync()).map(variable => [variable.id, variable]))
const paints = {}
const channels = color => [color.r, color.g, color.b].map(value => Math.round(value * 255))

async function resolveVariable (id, modeName) {
  const variable = await figma.variables.getVariableByIdAsync(id)
  const collection = await figma.variables.getVariableCollectionByIdAsync(variable.variableCollectionId)
  const mode = collection?.modes.find(item => item.name === modeName)
  const value = variable.valuesByMode[mode?.modeId ?? Object.keys(variable.valuesByMode)[0]]
  return resolveValue(value, modeName)
}

async function resolveValue (value, modeName) {
  if (value.type === 'VARIABLE_ALIAS') return resolveVariable(value.id, modeName)
  if (value.color) {
    const base = await resolveValue(value.color, modeName)
    return { rgb: base.rgb, a: base.a * value.opacity / 100 }
  }
  return { rgb: channels(value), a: value.a ?? 1 }
}

async function describeColor (color, opacity, variableId) {
  const key = variableId ?? `raw ${JSON.stringify(color)}`
  if (!paints[key]) {
    const name = variableId ? (await figma.variables.getVariableByIdAsync(variableId)).name : null
    const raw = { rgb: channels(color), a: color.a ?? 1 }
    paints[key] = { name, modes: {} }
    for (const mode of MODES) paints[key].modes[mode] = variableId ? await resolveVariable(variableId, mode) : raw
  }
  return { paint: key, opacity }
}

async function describePaints (list) {
  if (!Array.isArray(list)) return []
  const solid = list.filter(paint => paint.visible !== false && paint.type === 'SOLID')
  return Promise.all(solid.map(paint => describeColor(paint.color, paint.opacity ?? 1, paint.boundVariables?.color?.id)))
}

async function describeLayer (node) {
  const strokes = await describePaints(node.strokes)
  const shadows = (node.effects ?? []).filter(effect => effect.visible && effect.type === 'DROP_SHADOW')
  return {
    opacity: node.opacity,
    radius: node.topLeftRadius ?? 0,
    fills: await describePaints(node.fills),
    strokes: strokes.map(stroke => ({ ...stroke, width: node.strokeTopWeight ?? node.strokeWeight })),
    shadows: await Promise.all(shadows.map(async shadow => ({
      size: [shadow.offset.x, shadow.offset.y, shadow.radius, shadow.spread ?? 0],
      ...await describeColor(shadow.color, 1, shadow.boundVariables?.color?.id),
    }))),
  }
}

// Layers as large as the component. A state layer inside the border is smaller by the border.
function coveringChildren (parent, root) {
  const border = 2 * Math.max(...[root, ...root.children].map(node => node.strokes?.length ? node.strokeTopWeight : 0))
  return (parent.children ?? []).filter(child => child.visible && child.type !== 'TEXT' &&
    root.width - child.width < border + SIZE_EPSILON && root.height - child.height < border + SIZE_EPSILON)
}

// The surface is the chain of nested covering layers. Covering layers that lie above it are overlays, such as a state layer.
function surfaceNodes (root) {
  const nodes = [root]
  for (;;) {
    const next = coveringChildren(nodes[nodes.length - 1], root)[0]
    if (!next) return nodes
    nodes.push(next)
  }
}

function findVisible (node, type) {
  for (const child of node.children ?? []) {
    if (!child.visible || child.opacity === 0) continue
    if (child.type === type) return child
    const nested = findVisible(child, type)
    if (nested) return nested
  }
  return null
}

// An icon has no font, so it gets neutral values and only its colour and opacity matter.
function describeFont (node) {
  if (node.type !== 'TEXT') return { letterSpacing: { unit: 'PIXELS', value: 0 }, lineHeight: { unit: 'AUTO' } }
  return {
    fontFamily: node.fontName.family,
    fontSize: node.fontSize,
    fontWeight: node.fontWeight,
    letterSpacing: node.letterSpacing,
    lineHeight: node.lineHeight,
  }
}

async function describeText (text, root, container) {
  if (!text) return null
  let opacity = 1
  for (let node = text; node !== container && node !== root; node = node.parent) opacity *= node.opacity
  const box = text.absoluteBoundingBox
  const rootBox = root.absoluteBoundingBox
  return {
    left: box.x - rootBox.x,
    centerY: box.y + box.height / 2 - rootBox.y,
    ...describeFont(text),
    opacity,
    fills: await describePaints(text.fills),
  }
}

function describeParts (root) {
  const isDrawn = node => {
    for (let current = node; current !== root; current = current.parent) if (!current.visible || !current.opacity) return false
    return true
  }
  const rootBox = root.absoluteBoundingBox
  return Object.fromEntries(PART_NAMES.map(name => {
    const box = root.findOne(node => node.name === name && isDrawn(node))?.absoluteBoundingBox
    return [name, box ? [box.x - rootBox.x, box.y - rootBox.y, box.width, box.height] : null]
  }))
}

// A paint keeps a copy of the variable value, and Figma can draw an outdated copy after a script.
function isOutdated (node, paint) {
  const variable = localVariables.get(paint.boundVariables?.color?.id)
  if (!variable) return false
  return channels(variable.resolveForConsumer(node).value).some((channel, index) => Math.abs(channel - channels(paint.color)[index]) > 1)
}

function collectIssues (root, issues) {
  const addIssue = text => { issues[text] = (issues[text] ?? 0) + 1 }
  for (const node of [root, ...root.findAll(() => true)]) {
    for (const [property, bound] of Object.entries(node.boundVariables ?? {})) {
      for (const alias of [bound].flat()) if (alias.id && !localVariables.has(alias.id)) addIssue(`deleted or external variable on ${property}: ${node.name}`)
    }
    for (const property of ['fills', 'strokes']) {
      const list = Array.isArray(node[property]) ? node[property] : []
      if (list.some(paint => isOutdated(node, paint))) addIssue(`outdated colour in ${property}: ${node.name}`)
      if (node.visible && list.some(paint => paint.visible !== false && paint.type === 'SOLID' && !paint.boundVariables?.color)) addIssue(`colour without variable in ${property}: ${node.name}`)
    }
  }
}

async function describeVariant (variant) {
  const surface = surfaceNodes(variant)
  const [rootLayer, ...innerLayers] = await Promise.all(surface.map(describeLayer))
  const overlays = await Promise.all(coveringChildren(variant, variant).slice(1).map(describeLayer))
  return {
    axes: variant.variantProperties ?? {},
    width: variant.width,
    height: variant.height,
    layers: [{ ...rootLayer, overlays }, ...innerLayers],
    // A boolean operation is drawn with its own fill, not with the fills of its children, so an icon wrapped in one takes that colour.
    text: await describeText(findVisible(variant, 'TEXT') ?? findVisible(variant, 'BOOLEAN_OPERATION') ?? findVisible(variant, 'VECTOR'), variant, surface[surface.length - 1]),
    parts: describeParts(variant),
  }
}

// use_figma returns at most 64 KB, so repeated layers, texts and parts are sent once and referred to by index.
const pool = []
const poolIndexes = new Map()
function toPoolIndex (value) {
  const key = JSON.stringify(value)
  if (!poolIndexes.has(key)) poolIndexes.set(key, pool.push(value) - 1)
  return poolIndexes.get(key)
}
const packVariant = ({ axes, width, height, layers, text, parts }) =>
  [Object.values(axes).join('|'), width, height, layers.map(toPoolIndex), toPoolIndex(text), toPoolIndex(parts)]

const sets = []
for (const nodeId of NODE_IDS) {
  const set = await figma.getNodeByIdAsync(nodeId)
  const components = ['COMPONENT_SET', 'FRAME'].includes(set.type) ? set.children : [set]
  const issues = {}
  const variants = []
  for (const component of components) {
    collectIssues(component, issues)
    variants.push(await describeVariant(component))
  }
  sets.push({ nodeId, name: set.name, issues, axisNames: Object.keys(variants[0].axes), variants: variants.map(packVariant) })
}
return JSON.stringify({ paints, pool, sets })
