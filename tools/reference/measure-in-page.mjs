/**
 * Runs inside the page, so it must not use anything from outside its own body.
 * Reads geometry and computed styles of every case and samples the drawn fill from the screenshot.
 */
export async function measureInPage ({ rootSelector, textSelector, parts, screenshot, scale, fillInset }) {
  // Far enough from the component to miss its shadow, and still inside the padding of the case.
  const surfaceDistance = 12
  const image = new Image()
  image.src = `data:image/png;base64,${screenshot}`
  await image.decode()
  const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height })
  const context = canvas.getContext('2d', { willReadFrequently: true })
  context.drawImage(image, 0, 0)

  const pixel = (x, y) => [...context.getImageData(Math.round(x * scale), Math.round(y * scale), 1, 1).data.slice(0, 3)]
  const innerOpacity = (node, root) => {
    let opacity = 1
    for (let current = node; current !== root; current = current.parentElement) opacity *= Number(getComputedStyle(current).opacity)
    return opacity
  }
  const textBox = node => {
    const range = document.createRange()
    range.selectNodeContents(node)
    return range.getBoundingClientRect()
  }

  const measureText = (root, box) => {
    // Some components, such as VAvatar, hold their text themselves.
    const node = textSelector === ':scope' ? root : root.querySelector(textSelector)
    const opacity = node ? innerOpacity(node, root) : 0
    if (!opacity) return null
    const style = getComputedStyle(node)
    const text = textBox(node)
    // An empty element, such as the content of a progress circle without a slot, holds no text.
    // An icon is empty too, but it draws its glyph in ::before.
    const drawsGlyph = getComputedStyle(node, '::before').content !== 'none'
    if (!drawsGlyph && (!text.width || !text.height)) return null
    return {
      box: [text.left - box.left, text.top - box.top, text.width, text.height],
      left: text.left - box.left,
      centerY: (text.top + text.bottom) / 2 - box.top,
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      letterSpacing: style.letterSpacing,
      lineHeight: style.lineHeight,
      color: style.color,
      opacity,
    }
  }

  const measureParts = (root, box) => Object.fromEntries(Object.entries(parts).map(([name, selector]) => {
    const node = root.querySelector(selector)
    if (!node || !innerOpacity(node, root)) return [name, null]
    const part = node.getBoundingClientRect()
    return [name, [part.left - box.left, part.top - box.top, part.width, part.height]]
  }))

  // VBtn draws its focus ring as the border of ::after.
  const measureRing = root => {
    const style = getComputedStyle(root, '::after')
    const opacity = Number(style.opacity)
    if (style.content === 'none' || !opacity || !parseFloat(style.borderTopWidth)) return null
    return { width: style.borderTopWidth, color: style.borderTopColor, opacity }
  }

  return [...document.querySelectorAll('[data-case]')].map(cell => {
    const root = rootSelector ? cell.querySelector(rootSelector) : cell.firstElementChild
    const box = root.getBoundingClientRect()
    const style = getComputedStyle(root)
    const middle = box.top + scrollY + box.height / 2
    return {
      key: cell.dataset.case,
      pageLeft: box.left + scrollX,
      pageTop: box.top + scrollY,
      width: box.width,
      height: box.height,
      radius: style.borderTopLeftRadius,
      borderWidth: style.borderTopStyle === 'none' ? '0px' : style.borderTopWidth,
      borderColor: style.borderTopColor,
      ring: measureRing(root),
      shadow: style.boxShadow,
      opacity: Number(style.opacity),
      surface: pixel(cell.getBoundingClientRect().left - surfaceDistance, middle),
      fill: pixel(box.left + fillInset, middle),
      text: measureText(root, box),
      parts: measureParts(root, box),
    }
  })
}
