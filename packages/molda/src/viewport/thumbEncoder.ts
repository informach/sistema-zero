import { MOLDA_LIMITS } from '../core/limits'

/**
 * Degraus da foto do cartão (largura, altura, qualidade), do mais nítido ao mais leve.
 * Vale o primeiro que cabe no teto persistido (`MOLDA_LIMITS.maxThumbChars`): o servidor
 * descarta, sem erro, a miniatura acima dele.
 */
export const MOLDA_THUMB_STEPS: readonly (readonly [number, number, number])[] = [
  [256, 160, 0.7],
  [256, 160, 0.55],
  [224, 140, 0.55],
  [192, 120, 0.55],
  [160, 100, 0.5],
  [128, 80, 0.45],
]

/** Converte o RGBA invertido do WebGL em JPEG dentro do teto persistido. */
export function encodeThumb(
  pixels: Uint8Array,
  width: number,
  height: number,
  png = false,
  createCanvas: () => HTMLCanvasElement = () => document.createElement('canvas'),
): string | null {
  const canvas = createCanvas()
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext('2d')
  if (!context) return null
  const image = context.createImageData(width, height)
  const row = width * 4
  for (let y = 0; y < height; y += 1) {
    const source = (height - 1 - y) * row
    image.data.set(pixels.subarray(source, source + row), y * row)
  }
  context.putImageData(image, 0, 0)
  if (png) {
    const url = canvas.toDataURL('image/png')
    return url.startsWith('data:image/png;base64,') && url.length <= 8 * 1024 * 1024 ? url : null
  }
  let step: HTMLCanvasElement | null = null
  for (const [stepWidth, stepHeight, quality] of MOLDA_THUMB_STEPS) {
    // Proporção da foto mantida: o degrau só encolhe, nunca estica nem corta.
    const scale = Math.min(1, stepWidth / width, stepHeight / height)
    const outWidth = Math.max(1, Math.round(width * scale))
    const outHeight = Math.max(1, Math.round(height * scale))
    let target = canvas
    if (outWidth !== width || outHeight !== height) {
      step ??= createCanvas()
      step.width = outWidth
      step.height = outHeight
      const stepContext = step.getContext('2d')
      if (!stepContext) return null
      stepContext.imageSmoothingEnabled = true
      stepContext.imageSmoothingQuality = 'high'
      stepContext.drawImage(canvas, 0, 0, outWidth, outHeight)
      target = step
    }
    const url = target.toDataURL('image/jpeg', quality)
    if (url.startsWith('data:image/jpeg') && url.length <= MOLDA_LIMITS.maxThumbChars) return url
  }
  return null
}
