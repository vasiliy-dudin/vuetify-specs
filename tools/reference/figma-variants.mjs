/** Reads Figma variant properties from a name such as "Color=Primary, Variant=Flat". */
function parseVariantName (name) {
  return Object.fromEntries(name.split(', ').map(pair => pair.split('=').map(part => part.trim())))
}

function isDrawn (node) {
  return node.visible !== false && node.opacity !== 0
}

/** Boxes of the visible texts and of the named layers of a variant, relative to the variant, in CSS pixels. */
function maskBoxes (variant, layerNames) {
  const origin = variant.absoluteBoundingBox
  const boxes = []
  const walk = node => {
    if (!isDrawn(node)) return
    if ((node.type === 'TEXT' || layerNames.includes(node.name)) && node.absoluteBoundingBox) {
      const { x, y, width, height } = node.absoluteBoundingBox
      boxes.push([x - origin.x, y - origin.y, width, height])
    }
    for (const child of node.children ?? []) walk(child)
  }
  for (const child of variant.children ?? []) walk(child)
  return boxes
}

function variantName (node, components) {
  if (node.type === 'COMPONENT') return node.name
  if (node.type === 'INSTANCE') return components[node.componentId]?.name ?? null
  return null
}

/**
 * Lists the variants held by a component set, or the instances held by a frame, of one REST node response.
 * Each entry has the Figma variant properties and the boxes needed to crop and mask its image:
 * texts, and the layers named in maskedLayers.
 */
export function readVariants ({ document, components = {} }, maskedLayers = []) {
  const holders = document.type === 'COMPONENT' ? [document] : document.children ?? []
  return holders.filter(isDrawn).flatMap(node => {
    const name = variantName(node, components)
    if (!name || !name.includes('=')) return []
    return [{
      id: node.id,
      properties: parseVariantName(name),
      box: node.absoluteBoundingBox,
      renderBox: node.absoluteRenderBounds ?? node.absoluteBoundingBox,
      maskBoxes: maskBoxes(node, maskedLayers),
    }]
  })
}
