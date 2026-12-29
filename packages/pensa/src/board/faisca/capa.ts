import { svgDataUrl } from '@sistemazero/core/cena-art'
import type { PensaBoardDocument } from '@sistemazero/core/pensa'
import { type FaiscaItem, type FaiscaPoint, faiscaFigure, faiscaSlots } from './model'

/**
 * A capa da ideia feita no APARELHO (galeria "Minhas ideias" da Faísca, decisão 4 de 19/12/2026):
 * quando o Quem ou o Onde é um desenho (traços ou desenho do Pinta), o resumo do servidor não tem
 * figura para a capa. Aqui o Onde vai ao fundo e o Quem na frente, num canvas de 160 × 120, e a
 * imagem (WebP, ou JPEG onde o navegador não faz WebP) vai junto do salvar; o servidor a guarda na
 * miniatura do quadro. Sem desenho nesses dois lugares, sem canvas ou acima do teto: `null` (a
 * galeria desenha a capa com as figuras, como antes).
 */
export const FAISCA_CAPA_LARGURA = 160
export const FAISCA_CAPA_ALTURA = 120
/** O teto do servidor (`PensaBoardSaveSchema.cover`). */
export const FAISCA_CAPA_MAX = 20_000

const temDesenho = (item: FaiscaItem | null) => Boolean(item && (item.strokes || item.image))

/** A ideia precisa de capa feita no aparelho? */
export function faiscaPrecisaDeCapa(doc: PensaBoardDocument): boolean {
  const slots = faiscaSlots(doc)
  return Boolean(slots && (temDesenho(slots.items.quem) || temDesenho(slots.items.onde)))
}

function carregar(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => resolve(null)
    img.src = src
  })
}

/** A imagem do item: o desenho do Pinta, a figura pronta, ou `null` (traços ou nada). */
async function imagemDo(item: FaiscaItem | null): Promise<HTMLImageElement | null> {
  if (!item) return null
  if (item.image) return carregar(item.image)
  const figura = faiscaFigure(item.figure)
  return figura ? carregar(svgDataUrl(figura.svg)) : null
}

type Caixa = { x: number; y: number; w: number; h: number }

function contida(lw: number, lh: number, caixa: Caixa, cobrir: boolean): Caixa {
  const escala = (cobrir ? Math.max : Math.min)(caixa.w / lw, caixa.h / lh)
  const w = lw * escala
  const h = lh * escala
  return { x: caixa.x + (caixa.w - w) / 2, y: caixa.y + (caixa.h - h) / 2, w, h }
}

function tracos(ctx: CanvasRenderingContext2D, strokes: FaiscaPoint[][], caixa: Caixa): void {
  const pontos = strokes.flat()
  const xs = pontos.map((p) => p.x)
  const ys = pontos.map((p) => p.y)
  const x0 = Math.min(...xs)
  const y0 = Math.min(...ys)
  const lw = Math.max(1, Math.max(...xs) - x0)
  const lh = Math.max(1, Math.max(...ys) - y0)
  const alvo = contida(
    lw,
    lh,
    { ...caixa, x: caixa.x + 8, y: caixa.y + 8, w: caixa.w - 16, h: caixa.h - 16 },
    false,
  )
  const escala = alvo.w / lw
  ctx.save()
  ctx.strokeStyle = '#1b2a4a'
  ctx.lineWidth = 3
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  for (const stroke of strokes) {
    ctx.beginPath()
    stroke.forEach((p, i) => {
      const x = alvo.x + (p.x - x0) * escala
      const y = alvo.y + (p.y - y0) * escala
      if (i) ctx.lineTo(x, y)
      else ctx.moveTo(x, y)
    })
    if (stroke.length === 1) ctx.lineTo(alvo.x + ((stroke[0]?.x ?? x0) - x0) * escala + 0.1, alvo.y)
    ctx.stroke()
  }
  ctx.restore()
}

async function desenhar(
  ctx: CanvasRenderingContext2D,
  item: FaiscaItem | null,
  caixa: Caixa,
  cobrir: boolean,
): Promise<void> {
  if (!item) return
  if (item.strokes) {
    tracos(ctx, item.strokes, caixa)
    return
  }
  const img = await imagemDo(item)
  if (!img?.naturalWidth || !img.naturalHeight) return
  const alvo = contida(img.naturalWidth, img.naturalHeight, caixa, cobrir)
  ctx.drawImage(img, alvo.x, alvo.y, alvo.w, alvo.h)
}

/** A capa (data URL) da ideia, ou `null`. Nunca lança. */
export async function faiscaCapa(doc: PensaBoardDocument): Promise<string | null> {
  try {
    if (!faiscaPrecisaDeCapa(doc) || typeof document === 'undefined') return null
    const slots = faiscaSlots(doc)
    if (!slots) return null
    const canvas = document.createElement('canvas')
    canvas.width = FAISCA_CAPA_LARGURA
    canvas.height = FAISCA_CAPA_ALTURA
    const ctx = canvas.getContext('2d')
    if (!ctx) return null
    const tudo = { x: 0, y: 0, w: FAISCA_CAPA_LARGURA, h: FAISCA_CAPA_ALTURA }
    const onde = slots.items.onde
    const quem = slots.items.quem
    ctx.fillStyle = onde ? '#ffffff' : '#fff7dc'
    ctx.fillRect(0, 0, tudo.w, tudo.h)
    await desenhar(ctx, onde, tudo, !onde?.strokes)
    // Com o lugar ao fundo, quem brinca fica na frente, menor e embaixo (como a capa da galeria).
    await desenhar(
      ctx,
      quem,
      onde ? { x: tudo.w * 0.18, y: tudo.h * 0.22, w: tudo.w * 0.64, h: tudo.h * 0.74 } : tudo,
      false,
    )
    for (const [tipo, qualidade] of [
      ['image/webp', 0.8],
      ['image/jpeg', 0.8],
      ['image/jpeg', 0.6],
    ] as const) {
      const url = canvas.toDataURL(tipo, qualidade)
      if (url.startsWith(`data:${tipo};base64,`) && url.length <= FAISCA_CAPA_MAX) return url
    }
    return null
  } catch {
    return null
  }
}
