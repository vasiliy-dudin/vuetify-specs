import { colorDistance } from './colour.mjs'

const COLOR_TOLERANCE = 1.5
const OPACITY_TOLERANCE = 0.004
// Palettes, parameters of Vuetify and old groups may have the right value, but a component is never bound to them.
const NEVER_BOUND = /^(colors-m|vuetify-variables)|DEPRECATED/

const isSameColor = (first, second) => colorDistance(first.rgb, second.rgb) <= COLOR_TOLERANCE && Math.abs(first.a - second.a) <= OPACITY_TOLERANCE

/** Returns the marker colour of a Figma paint with the opacities of its layers, or null when its variable is not in the tokens. */
function paintColor (paint, { nameOf, valueOf }) {
  const color = paint.variable && valueOf(nameOf(paint.variable))
  if (!color?.rgb) return null
  const opacities = paint.layers.map(({ opacity, variable }) => variable ? valueOf(nameOf(variable)) ?? opacity : opacity)
  return { rgb: color.rgb, a: opacities.reduce((product, opacity) => product * opacity, color.a) }
}

/**
 * Compares the variables of one Figma variant with the colours that Vuetify draws in the marker theme.
 * Returns the paints whose variable stands for nothing that Vuetify draws in this kind, with the colours of Vuetify that no paint covers.
 */
export function findWrongVariables (figmaPaints, vuetifyPaints, variables) {
  const drawn = figmaPaints.filter(paint => paint.variable).map(paint => ({ ...paint, color: paintColor(paint, variables) }))
  const isDrawn = (kind, color) => vuetifyPaints.some(paint => paint.kind === kind && isSameColor(paint, color))
  const wrong = drawn.filter(({ kind, color }) => !color || !isDrawn(kind, color))
  return wrong.map(({ kind, layer, variable, color }) => {
    const missing = vuetifyPaints.filter(paint => paint.kind === kind && !drawn.some(other => other.color && other.kind === kind && isSameColor(paint, other.color)))
    const sameRole = missing.filter(paint => color && colorDistance(paint.rgb, color.rgb) <= COLOR_TOLERANCE)
    return { kind, layer, variable: variables.nameOf(variable), problem: sameRole.length ? 'opacity' : 'colour', expected: sameRole.length ? sameRole : missing }
  })
}

/** Returns a function that names the Figma variables with a given marker colour. A colour with an opacity of its own is named with it. */
export function createNamer (names, valueOf) {
  const values = names.map(name => ({ name, value: valueOf(name) })).filter(({ value }) => value?.rgb)
  return color => {
    const exact = values.filter(({ name, value }) => !NEVER_BOUND.test(name) && isSameColor(value, color)).map(({ name }) => name)
    if (exact.length) return exact.join(' or ')
    const base = values.filter(({ name, value }) => /^(schemes|vuetify-variables)\//.test(name) && value.a === 1 && colorDistance(value.rgb, color.rgb) <= COLOR_TOLERANCE)
    return `${base[0]?.name ?? 'a colour that no variable has'} at ${color.a.toFixed(2)}`
  }
}
