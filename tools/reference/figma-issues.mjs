import { findShadowProblem } from './elevation.mjs'

const MAX_CHANNEL = 255
const CHANNEL_TOLERANCE = 1
const ALPHA_TOLERANCE = 0.01
const COMPARED_BLEND_MODES = ['PASS_THROUGH', 'NORMAL']

const isShown = item => item.visible !== false

// Bindings are nested differently for each property: an alias, a list of aliases, or an object of aliases.
function aliasIds (bound) {
  if (!bound || typeof bound !== 'object') return []
  return bound.type === 'VARIABLE_ALIAS' ? [bound.id] : Object.values(bound).flatMap(aliasIds)
}

const modeOf = (node, modes) => Object.values(node.explicitVariableModes ?? {}).map(id => modes[id]).find(Boolean)

// A paint keeps a copy of the variable value, and Figma can draw an outdated copy after a script.
function isOutdated ({ color, opacity = 1, boundVariables }, mode, byId) {
  const value = byId.get(boundVariables?.color?.id)?.modes?.[mode]
  if (!value) return false
  const drawn = [color.r, color.g, color.b].map(channel => channel * MAX_CHANNEL)
  return drawn.some((channel, index) => Math.abs(channel - value.rgb[index]) > CHANNEL_TOLERANCE) ||
    Math.abs((color.a ?? 1) * opacity - value.a) > ALPHA_TOLERANCE
}

/** Lists what a layer draws and compare.mjs cannot compare. Without this line the report would pass it as equal. */
function notCompared ({ fills = [], strokes = [], effects = [], blendMode = 'NORMAL', rectangleCornerRadii: radii = [] }) {
  return [
    ...[...fills, ...strokes].filter(paint => isShown(paint) && paint.type !== 'SOLID').map(paint => paint.type),
    ...effects.filter(effect => isShown(effect) && effect.type !== 'DROP_SHADOW').map(effect => effect.type),
    ...(COMPARED_BLEND_MODES.includes(blendMode) ? [] : [`blend mode ${blendMode}`]),
    ...(new Set(radii).size > 1 ? [`corners ${radii.join(' ')}`] : []),
  ]
}

/** Lists numbers of a layer that have variables in the kit but are typed by hand: radius, opacity and the font. */
function typedNumbers ({ type, fills = [], strokes = [], cornerRadius, rectangleCornerRadii, opacity = 1, style, styles, boundVariables: bound = {} }) {
  const isDrawn = [...fills, ...strokes].some(isShown)
  const hasRadius = isDrawn && type !== 'ELLIPSE' && Boolean(cornerRadius || rectangleCornerRadii?.some(Boolean))
  const hasTypedFont = type === 'TEXT' && style?.fontSize && !styles?.text && !bound.fontSize
  return [
    ...(hasRadius && !bound.rectangleCornerRadii && !bound.cornerRadius ? ['radius'] : []),
    ...(opacity > 0 && opacity < 1 && !bound.opacity ? ['opacity'] : []),
    ...(hasTypedFont ? ['font size'] : []),
  ]
}

/** Counts problems in the variants of a set: unknown variables, old shadows, outdated copies of colours, colours without a variable, looks that are not compared. */
export function collectIssues (set, variants, { byId, modes }, styles) {
  const issues = {}
  const addIssue = text => { issues[text] = (issues[text] ?? 0) + 1 }
  const walk = (node, parentMode) => {
    const mode = modeOf(node, modes) ?? parentMode
    for (const [property, bound] of Object.entries(node.boundVariables ?? {})) {
      for (const id of aliasIds(bound)) if (!byId.has(id)) addIssue(`deleted or external variable on ${property}: ${node.name}`)
    }
    for (const property of ['fills', 'strokes']) {
      const solid = (node[property] ?? []).filter(paint => paint.type === 'SOLID')
      if (solid.some(paint => isOutdated(paint, mode, byId))) addIssue(`outdated colour in ${property}: ${node.name}`)
      // The colour of a mask is never drawn.
      if (node.visible !== false && !node.isMask && solid.some(paint => paint.visible !== false && !paint.boundVariables?.color)) addIssue(`colour without variable in ${property}: ${node.name}`)
    }
    // The look of a hidden layer or of a mask is never drawn.
    if (isShown(node) && !node.isMask) {
      const shadowProblem = findShadowProblem(node, styles)
      if (shadowProblem) addIssue(`${shadowProblem}: ${node.name}`)
      for (const number of typedNumbers(node)) addIssue(`${number} without variable: ${node.name}`)
      for (const look of notCompared(node)) addIssue(`not compared, check by eye: ${look} on ${node.name}`)
    }
    for (const child of node.children ?? []) walk(child, mode)
  }
  const setMode = modeOf(set, modes) ?? 'Light'
  for (const variant of variants) walk(variant, setMode)
  return issues
}
