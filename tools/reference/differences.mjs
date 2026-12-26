import { colorDistance, toHex } from './colour.mjs'

// Chrome rounds each transparent layer to 8 bits. The largest error found on VBtn was 2.98 of 255.
const COLOR_TOLERANCE = 3
const ROUNDING = 0.1
// Chrome centres the content on fractions of a pixel, Figma on whole pixels.
const SUBPIXEL = 0.2
// Vuetify writes a fully round corner as 9999px, Figma files use 500 or 9999.
const PILL_RADIUS = 500
const NUMBER_TOLERANCES = {
  width: 1,
  height: ROUNDING,
  textLeft: SUBPIXEL,
  textCenterY: 0.5,
  fontSize: 0,
  fontWeight: 0,
  letterSpacing: 0.05,
  lineHeight: 0.05,
}
const COLORS = ['fill', 'textColor']
const TEXTS = ['fontFamily', 'textVisible']

const PRECISION = 100
const formatNumber = value => value === undefined ? 'none' : String(Math.round(value * PRECISION) / PRECISION)

function strokeDifferences (expected, actual) {
  const differences = []
  for (let index = 0; index < Math.max(expected.length, actual.length); index++) {
    const [first, second] = [expected[index], actual[index]]
    const isSame = first && second && first.width === second.width && colorDistance(first.color, second.color) <= COLOR_TOLERANCE
    const format = stroke => stroke ? `${stroke.width}px ${toHex(stroke.color)}` : 'none'
    if (!isSame) differences.push({ property: `stroke ${index + 1}`, isColor: true, expected: format(first), actual: format(second) })
  }
  return differences
}

function shadowDifferences (expected, actual) {
  const format = layers => [...layers].sort().join(' + ') || 'none'
  return format(expected) === format(actual) ? [] : [{ property: 'shadow', expected: format(expected), actual: format(actual) }]
}

/** Compares the radius itself, not only its look at this height: 24 and "pill" differ on taller sizes. */
function radiusDifferences ({ radius: expected, height }, { radius: actual }) {
  const isRound = expected >= PILL_RADIUS || expected === height / 2
  const isSame = isRound ? actual >= height / 2 : Math.abs(expected - actual) <= ROUNDING
  return isSame ? [] : [{ property: 'radius', expected: formatNumber(expected), actual: formatNumber(actual) }]
}

function simpleDifference (property, expected, actual) {
  if (expected === null || expected === undefined || actual === undefined) return []
  if (COLORS.includes(property)) {
    return colorDistance(expected, actual) <= COLOR_TOLERANCE ? [] : [{ property, isColor: true, expected: toHex(expected), actual: toHex(actual) }]
  }
  if (TEXTS.includes(property)) return expected === actual ? [] : [{ property, expected: String(expected), actual: String(actual) }]
  if (actual !== null && Math.abs(expected - actual) <= NUMBER_TOLERANCES[property]) return []
  return [{ property, expected: formatNumber(expected), actual: actual === null ? 'auto' : formatNumber(actual) }]
}

/** Returns the properties in which a Figma variant differs from Vuetify beyond the tolerance. */
export function findDifferences (expected, actual, only) {
  const isChecked = property => !only || only.includes(property)
  return [
    ...[...Object.keys(NUMBER_TOLERANCES), ...COLORS, ...TEXTS].filter(isChecked)
      .flatMap(property => simpleDifference(property, expected[property], actual[property])),
    ...(isChecked('radius') ? radiusDifferences(expected, actual) : []),
    ...(isChecked('strokes') ? strokeDifferences(expected.strokes, actual.strokes) : []),
    ...(isChecked('shadow') ? shadowDifferences(expected.shadow, actual.shadow) : []),
  ]
}
