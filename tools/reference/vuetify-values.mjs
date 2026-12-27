import { parseColor } from './colour.mjs'

const PERCENT = 100
const SHADOW_PATTERN = /((?:rgba?|color)\([^)]*\)) (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px (-?[\d.]+)px/g

/**
 * Colour of something drawn on the component, as seen on screen.
 * The sampled fill already contains the component opacity, so only the drawn colour is scaled by it.
 */
function visibleColor (color, opacity, { opacity: rootOpacity, surface, fill }) {
  const { rgb, a } = parseColor(color)
  const alpha = a * opacity
  return rgb.map((channel, index) =>
    rootOpacity * alpha * channel + (1 - alpha) * fill[index] + alpha * (1 - rootOpacity) * surface[index])
}

function strokes (measured) {
  const list = []
  if (parseFloat(measured.borderWidth)) list.push({ width: parseFloat(measured.borderWidth), color: visibleColor(measured.borderColor, 1, measured) })
  if (measured.ring) list.push({ width: parseFloat(measured.ring.width), color: visibleColor(measured.ring.color, measured.ring.opacity, measured) })
  return list
}

function shadow (measured) {
  return [...measured.shadow.matchAll(SHADOW_PATTERN)]
    .map(([, color, ...sizes]) => ({ sizes: sizes.map(Number), alpha: parseColor(color).a }))
    .filter(({ sizes }) => sizes.some(Boolean))
    .map(({ sizes, alpha }) => `${sizes.join(' ')} / ${alpha.toFixed(2)}`)
}

function textValues (measured) {
  const { text } = measured
  if (!text) return { textVisible: false }
  return {
    textVisible: true,
    textLeft: text.left,
    textCenterY: text.centerY,
    fontFamily: text.fontFamily.split(',')[0].replaceAll('"', ''),
    fontSize: parseFloat(text.fontSize),
    fontWeight: Number(text.fontWeight),
    letterSpacing: parseFloat(text.letterSpacing) || 0,
    lineHeight: text.lineHeight === 'normal' ? null : parseFloat(text.lineHeight),
    textColor: visibleColor(text.color, text.opacity, measured),
  }
}

function radius ({ radius: value, height }) {
  return value.endsWith('%') ? parseFloat(value) / PERCENT * height : parseFloat(value)
}

/** Converts one measured Vuetify case to the values that compare.mjs understands. */
export function vuetifyValues (measured) {
  return {
    width: measured.width,
    height: measured.height,
    radius: radius(measured),
    fill: measured.fill,
    strokes: strokes(measured),
    shadow: shadow(measured),
    parts: measured.parts,
    ...textValues(measured),
  }
}
