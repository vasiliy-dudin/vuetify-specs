const COLOR_PATTERN = /^(?:rgba?\(|color\(srgb )([\d.e+-]+)[, ]+([\d.e+-]+)[, ]+([\d.e+-]+)(?:\s*[,/]\s*([\d.e+-]+))?\)$/
const MAX_CHANNEL = 255

/** Parses a computed CSS colour into { rgb: 0–255, a: 0–1 }. */
export function parseColor (text) {
  const match = text.match(COLOR_PATTERN)
  if (!match) throw new Error(`Unknown colour format: ${text}`)
  const factor = text.startsWith('color(') ? MAX_CHANNEL : 1
  return { rgb: match.slice(1, 4).map(channel => Number(channel) * factor), a: Number(match[4] ?? 1) }
}

/** Draws a colour over an opaque backdrop. */
export function blend (backdrop, { rgb, a }) {
  return rgb.map((channel, index) => channel * a + backdrop[index] * (1 - a))
}

export function toHex (rgb) {
  return '#' + rgb.map(channel => Math.round(channel).toString(16).padStart(2, '0')).join('')
}

/** Returns the largest channel difference between two opaque colours. */
export function colorDistance (first, second) {
  return Math.max(...first.map((channel, index) => Math.abs(channel - second[index])))
}
