/**
 * Runs inside the browser page, so it must not use anything from outside its own body.
 * Compares crops of the Vuetify screenshot with Figma images and returns, per case, the pixels that differ.
 * Texts are masked: Chrome and Figma draw glyphs differently, and text values are compared by compare.mjs.
 */
export async function comparePixelsInPage ({ sources, jobs, scale, tolerance, maskMargin, shift, allowedCluster, strongDifference }) {
  const images = new Map()
  const loadImage = async source => {
    if (!images.has(source)) {
      const image = new Image()
      image.src = sources[source]
      await image.decode()
      images.set(source, image)
    }
    return images.get(source)
  }
  const pixelsOf = (width, height, draw) => {
    const canvas = Object.assign(document.createElement('canvas'), { width, height })
    const context = canvas.getContext('2d', { willReadFrequently: true })
    draw(context)
    return { width, height, data: context.getImageData(0, 0, width, height).data, canvas }
  }
  const toDevice = value => Math.round(value * scale)

  const vuetifyPixels = async ({ image, rect }) => {
    const source = await loadImage(image)
    const [left, top, width, height] = rect.map(toDevice)
    return pixelsOf(width, height, context => context.drawImage(source, left, top, width, height, 0, 0, width, height))
  }
  // Figma renders without a background, so the image is put on the colour that Vuetify has behind the component.
  // An image larger than the node also holds its shadow: then the node starts at the offset.
  const figmaPixels = async ({ image, offset, width, height }, surface) => {
    const source = await loadImage(image)
    if (source.width === toDevice(width) && source.height === toDevice(height)) offset = [0, 0]
    return pixelsOf(toDevice(width), toDevice(height), context => {
      context.fillStyle = `rgb(${surface.join(',')})`
      context.fillRect(0, 0, context.canvas.width, context.canvas.height)
      context.drawImage(source, -toDevice(offset[0]), -toDevice(offset[1]))
    })
  }
  const maskOf = (width, height, boxes) => {
    const mask = new Uint8Array(width * height)
    for (const box of boxes) {
      const [left, top, boxWidth, boxHeight] = box.map(toDevice)
      for (let y = Math.max(0, top - maskMargin); y < Math.min(height, top + boxHeight + maskMargin); y++) {
        mask.fill(1, y * width + Math.max(0, left - maskMargin), y * width + Math.min(width, left + boxWidth + maskMargin))
      }
    }
    return mask
  }
  // How far a pixel lies outside the colours around a point of the other image, per channel.
  // A smoothed edge blends its neighbours, so it lies between them; a missing line has no such neighbours on the side that lacks it.
  const outsideNeighbours = (pixels, index, other, x, y) => {
    let largest = 0
    for (let channel = 0; channel < 3; channel++) {
      let [low, high] = [Infinity, -Infinity]
      for (let dy = -shift; dy <= shift; dy++) {
        for (let dx = -shift; dx <= shift; dx++) {
          const [nx, ny] = [x + dx, y + dy]
          if (nx < 0 || ny < 0 || nx >= other.width || ny >= other.height) continue
          const value = other.data[(ny * other.width + nx) * 4 + channel]
          ;[low, high] = [Math.min(low, value), Math.max(high, value)]
        }
      }
      const value = pixels.data[index + channel]
      largest = Math.max(largest, low - value, value - high)
    }
    return largest
  }

  // A layer that hugs text can differ in width, so the left half is aligned left and the right half right.
  const compare = (vuetify, figma, vuetifyMask, figmaMask) => {
    const width = Math.min(vuetify.width, figma.width)
    const height = Math.min(vuetify.height, figma.height)
    const differs = new Uint8Array(width * height)
    let [count, largest] = [0, 0]
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const isRight = x >= width / 2
        const vx = isRight ? x + vuetify.width - width : x
        const fx = isRight ? x + figma.width - width : x
        if (vuetifyMask[y * vuetify.width + vx] || figmaMask[y * figma.width + fx]) continue
        const fromFigma = outsideNeighbours(figma, (y * figma.width + fx) * 4, vuetify, vx, y)
        const fromVuetify = outsideNeighbours(vuetify, (y * vuetify.width + vx) * 4, figma, fx, y)
        const difference = Math.max(fromFigma, fromVuetify)
        largest = Math.max(largest, difference)
        if (difference > tolerance) [differs[y * width + x], count] = [1, count + 1]
      }
    }
    return { width, height, differs, count, largest }
  }
  // Size of the largest group of touching differing pixels. Edge smoothing leaves scattered dots, a real difference a group.
  const largestCluster = ({ width, height, differs }) => {
    const seen = new Uint8Array(differs.length)
    let largestSize = 0
    for (let start = 0; start < differs.length; start++) {
      if (!differs[start] || seen[start]) continue
      const stack = [start]
      seen[start] = 1
      let size = 0
      while (stack.length) {
        const index = stack.pop()
        size++
        const [x, y] = [index % width, Math.floor(index / width)]
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const [nx, ny] = [x + dx, y + dy]
            const next = ny * width + nx
            if (nx < 0 || ny < 0 || nx >= width || ny >= height || !differs[next] || seen[next]) continue
            seen[next] = 1
            stack.push(next)
          }
        }
      }
      largestSize = Math.max(largestSize, size)
    }
    return largestSize
  }

  // Vuetify, Figma and the differing pixels in red, side by side.
  const picture = (vuetify, figma, result) => {
    const gap = 8
    const canvas = Object.assign(document.createElement('canvas'), { width: vuetify.width + figma.width + result.width + 2 * gap, height: Math.max(vuetify.height, figma.height) })
    const context = canvas.getContext('2d')
    context.drawImage(vuetify.canvas, 0, 0)
    context.drawImage(figma.canvas, vuetify.width + gap, 0)
    const left = vuetify.width + figma.width + 2 * gap
    context.globalAlpha = 0.35
    context.drawImage(vuetify.canvas, 0, 0, result.width, result.height, left, 0, result.width, result.height)
    context.globalAlpha = 1
    context.fillStyle = 'rgb(255,0,0)'
    for (let index = 0; index < result.differs.length; index++) {
      if (result.differs[index]) context.fillRect(left + index % result.width, Math.floor(index / result.width), 1, 1)
    }
    return canvas.toDataURL('image/png').split(',')[1]
  }

  const results = []
  for (const job of jobs) {
    const vuetify = await vuetifyPixels(job.vuetify)
    const figma = await figmaPixels(job.figma, job.surface)
    const vuetifyMask = maskOf(vuetify.width, vuetify.height, job.vuetify.textBoxes)
    const figmaMask = maskOf(figma.width, figma.height, job.figma.textBoxes)
    const result = compare(vuetify, figma, vuetifyMask, figmaMask)
    const cluster = largestCluster(result)
    const isSame = cluster <= allowedCluster && result.largest <= strongDifference
    results.push({ key: job.key, count: result.count, cluster, largest: result.largest, isSame, picture: isSame || !job.withPicture ? null : picture(vuetify, figma, result) })
  }
  return results
}
