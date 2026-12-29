import { type CharacterFace, expressions, faceUrl } from '@sistemazero/core/character-face'
import type { AnimatedSpriteAsset } from '../core/project'

type Layout = {
  columns: number
  rows: number
  frameWidth: number
  frameHeight: number
  cells: ReadonlyArray<{ col: number; row: number }>
}
async function decode(url: string) {
  const img = new Image()
  img.src = url
  await img.decode()
  return img
}

/** Amplia por fator inteiro e preserva os pixels do corpo em personagens pequenos. */
export function faceScale(pack: Layout) {
  const longest = Math.max(pack.frameWidth, pack.frameHeight)
  const width = pack.columns * pack.frameWidth,
    height = pack.rows * pack.frameHeight * expressions.length
  return Math.max(
    1,
    Math.min(
      Math.ceil(96 / longest),
      Math.floor(16384 / Math.max(width, height)),
      Math.floor(Math.sqrt(32000000 / (width * height))),
    ),
  )
}

/** Keep animation indices stable. Old readers still see normal in the first bank. */
export async function faceSheet(
  source: string,
  face: CharacterFace,
  pack: Layout,
  thumb = false,
): Promise<string | null> {
  const { columns, rows } = pack
  const scale = faceScale(pack)
  const w = pack.frameWidth * scale,
    h = pack.frameHeight * scale
  const banks = thumb ? expressions.slice(0, 1) : expressions
  const width = columns * w,
    height = rows * h * banks.length
  if (width > 16384 || height > 16384 || width * height > 32_000_000) return null
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  try {
    ctx.imageSmoothingEnabled = false
    const base = await decode(source)
    for (const [index, emotion] of banks.entries()) {
      const layer = await decode(faceUrl(face, emotion, w, h))
      const top = index * rows * h
      ctx.drawImage(base, 0, top, width, rows * h)
      for (const { col, row } of pack.cells) ctx.drawImage(layer, col * w, top + row * h, w, h)
    }
    const url = canvas.toDataURL('image/png')
    return url === 'data:,' ? null : url
  } catch {
    return null
  }
}

export function faceThumb(asset: AnimatedSpriteAsset, base: string | null) {
  return base && asset.carinha
    ? faceSheet(
        base,
        asset.carinha,
        {
          columns: 1,
          rows: 1,
          frameWidth: asset.frameWidth,
          frameHeight: asset.frameHeight,
          cells: [{ col: 0, row: 0 }],
        },
        true,
      )
    : base
}
