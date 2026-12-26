// Read-only script for the Figma tool use_figma. Replace NODE_IDS with component sets of one page.
// It returns the raw layers of every variant; compare.mjs does the colour maths.
const NODE_IDS = ['__NODE_ID__']
const MODES = ['Light', 'Dark']
const SIZE_EPSILON = 0.5

let page = await figma.getNodeByIdAsync(NODE_IDS[0])
while (page.type !== 'PAGE') page = page.parent
await figma.setCurrentPageAsync(page)

const localIds = new Set((await figma.variables.getLocalVariablesAsync()).map(variable => variable.id))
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

// A component can keep its fill on a nested instance of the same size. All such layers form its surface.
function surfaceNodes (root) {
  const nodes = [root]
  for (;;) {
    const parent = nodes[nodes.length - 1]
    const next = (parent.children ?? []).find(child => child.visible && child.type !== 'TEXT' &&
      Math.abs(child.width - root.width) < SIZE_EPSILON && Math.abs(child.height - root.height) < SIZE_EPSILON)
    if (!next) return nodes
    nodes.push(next)
  }
}

function findVisibleText (node) {
  for (const child of node.children ?? []) {
    if (!child.visible || child.opacity === 0) continue
    if (child.type === 'TEXT') return child
    const nested = findVisibleText(child)
    if (nested) return nested
  }
  return null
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
    fontFamily: text.fontName.family,
    fontSize: text.fontSize,
    fontWeight: text.fontWeight,
    letterSpacing: text.letterSpacing,
    lineHeight: text.lineHeight,
    opacity,
    fills: await describePaints(text.fills),
  }
}

function collectIssues (root, issues) {
  const addIssue = text => { issues[text] = (issues[text] ?? 0) + 1 }
  for (const node of [root, ...root.findAll(() => true)]) {
    for (const [property, bound] of Object.entries(node.boundVariables ?? {})) {
      for (const alias of [bound].flat()) if (alias.id && !localIds.has(alias.id)) addIssue(`deleted or external variable on ${property}: ${node.name}`)
    }
    for (const property of ['fills', 'strokes']) {
      const list = Array.isArray(node[property]) ? node[property] : []
      if (node.visible && list.some(paint => paint.visible !== false && paint.type === 'SOLID' && !paint.boundVariables?.color)) addIssue(`colour without variable in ${property}: ${node.name}`)
    }
  }
}

async function describeVariant (variant) {
  const surface = surfaceNodes(variant)
  return {
    axes: variant.variantProperties ?? {},
    width: variant.width,
    height: variant.height,
    layers: await Promise.all(surface.map(describeLayer)),
    text: await describeText(findVisibleText(variant), variant, surface[surface.length - 1]),
  }
}

const sets = []
for (const nodeId of NODE_IDS) {
  const set = await figma.getNodeByIdAsync(nodeId)
  const components = set.type === 'COMPONENT_SET' ? set.children : [set]
  const issues = {}
  const variants = []
  for (const component of components) {
    collectIssues(component, issues)
    variants.push(await describeVariant(component))
  }
  sets.push({ nodeId, name: set.name, issues, variants })
}
return JSON.stringify({ paints, sets })
