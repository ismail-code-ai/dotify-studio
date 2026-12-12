export function fitLogo(input: ImageData) {
  let left = input.width,
    top = input.height,
    right = -1,
    bottom = -1
  for (let y = 0; y < input.height; y++)
    for (let x = 0; x < input.width; x++) {
      if (!input.data[(y * input.width + x) * 4 + 3]) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  if (right < 0) throw new Error('This logo is fully transparent. Choose a logo with visible artwork.')
  const contentWidth = right - left + 1
  const contentHeight = bottom - top + 1
  const pad = Math.max(2, Math.ceil(Math.max(contentWidth, contentHeight) * 0.08))
  const fitted = new ImageData(contentWidth + 2 * pad, contentHeight + 2 * pad)
  for (let y = 0; y < contentHeight; y++) {
    const start = ((top + y) * input.width + left) * 4
    const target = ((pad + y) * fitted.width + pad) * 4
    fitted.data.set(input.data.subarray(start, start + contentWidth * 4), target)
  }
  return fitted
}
