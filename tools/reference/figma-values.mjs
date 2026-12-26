import { blend } from './colour.mjs'

const PERCENT = 100

function drawLayers (layers, backdrop, paintColor, topColor) {
  const [layer, ...inner] = layers
  if (!layer) return topColor ? blend(backdrop, topColor) : backdrop
  const filled = layer.fills.reduce((color, fill) => blend(color, paintColor(fill)), backdrop)
  const content = drawLayers(inner, filled, paintColor, topColor)
  return blend(backdrop, { rgb: content, a: layer.opacity })
}

function toPixels ({ value, unit }, fontSize) {
  return unit === 'PERCENT' ? value * fontSize / PERCENT : value
}

function shadow (layers, paintColor) {
  return layers.flatMap(layer => layer.shadows)
    .map(item => `${item.size.join(' ')} / ${paintColor(item).a.toFixed(2)}`)
}

function textValues ({ text, layers }, surface, paintColor) {
  if (!text) return { textVisible: false }
  const color = paintColor(text.fills.at(-1))
  return {
    textVisible: true,
    textLeft: text.left,
    textCenterY: text.centerY,
    fontFamily: text.fontFamily,
    fontSize: text.fontSize,
    fontWeight: text.fontWeight,
    letterSpacing: toPixels(text.letterSpacing, text.fontSize),
    lineHeight: text.lineHeight.unit === 'AUTO' ? null : toPixels(text.lineHeight, text.fontSize),
    textColor: drawLayers(layers, surface, paintColor, { rgb: color.rgb, a: color.a * text.opacity }),
  }
}

/** Converts one measured Figma variant to the values that compare.mjs understands. */
export function figmaValues (variant, paints, mode, surface) {
  const paintColor = ({ paint, opacity }) => {
    const { rgb, a } = paints[paint].modes[mode]
    // Figma repeats the transparency of a bound variable in the paint opacity, so it must be counted once.
    return { rgb, a: a < 1 ? a : opacity }
  }
  const { layers, height } = variant
  return {
    width: variant.width,
    height,
    radius: Math.max(...layers.map(layer => layer.radius)),
    fill: drawLayers(layers, surface, paintColor),
    strokes: layers.flatMap(layer => layer.strokes)
      .map(stroke => ({ width: stroke.width, color: drawLayers(layers, surface, paintColor, paintColor(stroke)) })),
    shadow: shadow(layers, paintColor),
    ...textValues(variant, surface, paintColor),
  }
}
