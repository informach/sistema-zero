/**
 * A miniatura que viaja com o desenho para a conta (o `thumb` de cada `put`
 * da fila causal). É ela que a galeria mínima das criações mostra: sem ela o
 * cartão ficava só com o pincel de reserva.
 *
 * A "cara" do desenho é a MESMA da galeria (`thumbnailBitmap`/`thumbnailShapes`),
 * desenhada contida e centrada num quadro 8:5 de fundo branco e codificada em
 * JPEG. O servidor descarta, sem erro, a miniatura acima de
 * `CREATION_LIMITS.maxThumbChars`; por isso a escada de tamanho e qualidade:
 * vale a primeira que cabe.
 *
 * Nunca lança: sem canvas (happy-dom, worker), desenho sem prévia (mapa) ou
 * nada que caiba, devolve `null` e o desenho sobe sem miniatura, como antes.
 */
import { CREATION_LIMITS } from '@sistemazero/core/creations'
import { paintBitmap } from '../pixel/render'
import { svgToCanvas } from '../vector/rasterize'
import { vectorToSvg } from '../vector/svg'
import type { PintaWorkshopAsset } from './assetMemory'
import { thumbnailBitmap, thumbnailShapes } from './assetThumb'
import { type PintaAsset, resolveAssetPalette } from './project'

/** Largura, altura e qualidade de cada degrau, do mais nítido ao mais leve. */
export const PINTA_CLOUD_THUMB_STEPS: readonly (readonly [number, number, number])[] = [
  [240, 150, 0.7],
  [240, 150, 0.55],
  [200, 125, 0.55],
  [160, 100, 0.55],
  [120, 75, 0.5],
]

export interface PintaCloudThumbOptions {
  /** Teto em caracteres do data URL (padrão: o do servidor). */
  maxChars?: number
  /** Cria um canvas vazio (injetável nos testes: o happy-dom não tem canvas). */
  createCanvas?: () => HTMLCanvasElement
}

const defaultCanvas = (): HTMLCanvasElement => document.createElement('canvas')

/** O desenho em tamanho natural num canvas, e se ele é pixel art (sem suavizar). */
async function sourceOf(
  asset: PintaWorkshopAsset,
  createCanvas: () => HTMLCanvasElement,
): Promise<{ canvas: HTMLCanvasElement; pixelated: boolean } | null> {
  const bitmap = thumbnailBitmap(asset)
  if (bitmap) {
    if (!('paletteId' in asset)) return null
    const canvas = createCanvas()
    const painted = paintBitmap(canvas, bitmap, resolveAssetPalette(asset as PintaAsset))
    return painted ? { canvas, pixelated: true } : null
  }
  const doc = thumbnailShapes(asset)
  if (!doc || doc.shapes.length === 0 || doc.width <= 0 || doc.height <= 0) return null
  // Vetor: rasteriza já no tamanho do maior degrau (re-render, sem perda).
  const [maxW, maxH] = PINTA_CLOUD_THUMB_STEPS[0] ?? [240, 150]
  const scale = Math.min(maxW / doc.width, maxH / doc.height)
  const canvas = await svgToCanvas(vectorToSvg(doc), doc.width, doc.height, scale)
  return canvas ? { canvas, pixelated: false } : null
}

export async function pintaCloudThumb(
  asset: PintaWorkshopAsset,
  options: PintaCloudThumbOptions = {},
): Promise<string | null> {
  const maxChars = options.maxChars ?? CREATION_LIMITS.maxThumbChars
  const createCanvas = options.createCanvas ?? defaultCanvas
  try {
    if (!options.createCanvas && typeof document === 'undefined') return null
    const source = await sourceOf(asset, createCanvas)
    if (!source || source.canvas.width <= 0 || source.canvas.height <= 0) return null
    const out = createCanvas()
    for (const [width, height, quality] of PINTA_CLOUD_THUMB_STEPS) {
      out.width = width
      out.height = height
      const ctx = out.getContext('2d')
      if (!ctx) return null
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, width, height)
      const scale = Math.min(width / source.canvas.width, height / source.canvas.height)
      const drawW = Math.max(1, Math.round(source.canvas.width * scale))
      const drawH = Math.max(1, Math.round(source.canvas.height * scale))
      // Pixel art ampliada fica em blocos nítidos; reduzida, suaviza.
      ctx.imageSmoothingEnabled = !(source.pixelated && scale >= 1)
      ctx.drawImage(
        source.canvas,
        Math.round((width - drawW) / 2),
        Math.round((height - drawH) / 2),
        drawW,
        drawH,
      )
      const dataUrl = out.toDataURL('image/jpeg', quality)
      if (dataUrl.startsWith('data:image/jpeg') && dataUrl.length <= maxChars) return dataUrl
    }
    return null
  } catch {
    return null
  }
}

/**
 * Memória das últimas miniaturas por desenho e revisão (`id` + `updatedAt`):
 * a fila causal prepara o mesmo desenho várias vezes (nova tentativa, outro
 * desenho no mesmo lote) e a miniatura não muda sem o desenho mudar.
 */
const memo = new Map<string, Promise<string | null>>()
const MEMO_LIMIT = 64

export function pintaCloudThumbCached(asset: PintaWorkshopAsset): Promise<string | null> {
  const key = `${asset.id}:${asset.updatedAt}`
  const known = memo.get(key)
  if (known) return known
  const next = pintaCloudThumb(asset)
  memo.set(key, next)
  if (memo.size > MEMO_LIMIT) {
    const oldest = memo.keys().next().value
    if (oldest !== undefined) memo.delete(oldest)
  }
  return next
}
