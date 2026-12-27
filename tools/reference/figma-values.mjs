import { blend } from './colour.mjs'

const PERCENT = 100

/**
 * Draws nested layers over an opaque backdrop. topColor is drawn inside the innermost layer, such as a text,
 * and overlayColor above the overlays, such as a focus ring.
 */
function drawLayers (layers, backdrop, paintColor, { topColor, overlayColor } = {}) {
  const [layer, ...inner] = layers
  if (!layer) return topColor ? blend(backdrop, topColor) : backdrop
  const filled = layer.fills.reduce((color, fill) => blend(color, paintColor(fill)), backdrop)
  const content = drawLayers(inner, filled, paintColor, { topColor })
  const covered = (layer.overlays ?? []).reduce((color, overlay) => drawLayers([overlay], color, paintColor), content)
  return blend(backdrop, { rgb: overlayColor ? blend(covered, overlayColor) : covered, a: layer.opacity })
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
    textColor: drawLayers(layers, surface, paintColor, { topColor: { rgb: color.rgb, a: color.a * text.opacity } }),
  }
}

/** Converts one measured Figma variant to the values that compare.mjs understands. */
export function figmaValues (variant, paints, mode, surface) {
  const paintColor = ({ paint, opacity }) => {
    const { name, modes } = paints[paint]
    const { rgb, a } = modes[mode]
    // The opacity of a paint bound to a variable only repeats the variable in the mode of the page, so it is not used.
    return { rgb, a: name ? a : a * opacity }
  }
  const { layers, height } = variant
  const overlayStrokes = (layers[0].overlays ?? []).flatMap(layer => layer.strokes)
  return {
    width: variant.width,
    height,
    radius: Math.max(...layers.map(layer => layer.radius)),
    fill: drawLayers(layers, surface, paintColor),
    strokes: [
      ...layers.flatMap(layer => layer.strokes)
        .map(stroke => ({ width: stroke.width, color: drawLayers(layers, surface, paintColor, { topColor: paintColor(stroke) }) })),
      ...overlayStrokes
        .map(stroke => ({ width: stroke.width, color: drawLayers(layers, surface, paintColor, { overlayColor: paintColor(stroke) }) })),
    ],
    shadow: shadow(layers, paintColor),
    parts: variant.parts,
    ...textValues(variant, surface, paintColor),
  }
}
