/** A tela do Pinta pode ter muita margem vazia. Centraliza a figura inteira
 * no cartão e reserva 5% de cada lado. Não reduz uma figura que já preenche a tela. */
export function characterPlacement({
  width,
  height,
  data,
}: {
  width: number
  height: number
  data: Uint8ClampedArray
}) {
  let left = width
  let top = height
  let right = -1
  let bottom = -1
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (!data[(y * width + x) * 4 + 3]) continue
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x)
      bottom = Math.max(bottom, y)
    }
  }
  if (right < 0) return null
  const scale = 0.9 * Math.min(width / (right - left + 1), height / (bottom - top + 1))
  if (scale <= 1) return null
  return {
    x: (width - (left + right + 1) * scale) / 2,
    y: (height - (top + bottom + 1) * scale) / 2,
    width: width * scale,
    height: height * scale,
  }
}
