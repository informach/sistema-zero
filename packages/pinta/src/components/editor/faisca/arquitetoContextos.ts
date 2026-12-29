/**
 * As contas dos contextos de uso do Arquiteto (canvas "Pinta e Molda para o Arquiteto", prancha 3):
 * contraste WCAG, tons de cinza e simulação aproximada de daltonismo. Puro, sem DOM: as cascas de
 * vetor e de pixel do Arquiteto usam as mesmas.
 *
 * ⚠️ A simulação é aproximada (matrizes de Machado, Oliveira e Fernandes, 2009, severidade total,
 * aplicadas em sRGB linear): serve para comparar, nunca para diagnóstico. O texto da tela diz "como
 * alguém com deuteranopia PODE ver", nunca "como vê".
 */
import type { ArquitetoContexto } from '@sistemazero/core/creations/arquiteto-work'

type Rgb = [number, number, number]

function hexParaRgb(hex: string): Rgb | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m?.[1]) return null
  const n = Number.parseInt(m[1], 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function rgbParaHex(rgb: Rgb): string {
  return `#${rgb
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`
}

function linear(v: number): number {
  const c = v / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function canaisLineares([r, g, b]: Rgb): Rgb {
  return [linear(r), linear(g), linear(b)]
}

function deLinear(v: number): number {
  const c = Math.max(0, Math.min(1, v))
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055)
}

/** Luminância relativa (WCAG 2), 0 a 1. Cor inválida = 0. */
export function luminancia(hex: string): number {
  const rgb = hexParaRgb(hex)
  if (!rgb) return 0
  const [r, g, b] = canaisLineares(rgb)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

/** Razão de contraste WCAG entre duas cores (1 a 21). */
export function contraste(a: string, b: string): number {
  const x = luminancia(a)
  const y = luminancia(b)
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)
}

/** "3,5 : 1" (uma casa, vírgula). */
export function contrasteTexto(razao: number): string {
  return `${razao.toFixed(1).replace('.', ',')} : 1`
}

/** A cor em cinza com a mesma luminância (o contexto "Sem cor"). */
export function emCinza(hex: string): string {
  const g = deLinear(luminancia(hex))
  return rgbParaHex([g, g, g])
}

const MATRIZES = {
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
} as const

export type Daltonismo = keyof typeof MATRIZES

/** A cor como alguém com o tipo de daltonismo pode ver (aproximação). */
export function comoDaltonismo(hex: string, tipo: Daltonismo): string {
  const rgb = hexParaRgb(hex)
  if (!rgb) return hex
  const c = canaisLineares(rgb)
  const m = MATRIZES[tipo]
  return rgbParaHex(
    m.map((linha) => deLinear(linha[0] * c[0] + linha[1] * c[1] + linha[2] * c[2])) as Rgb,
  )
}

/** Como um contexto pinta uma cor do desenho (silhueta vira a tinta escura da plataforma). */
export function corNoContexto(hex: string, contexto: ArquitetoContexto): string {
  switch (contexto) {
    case 'semcor':
      return emCinza(hex)
    case 'deuteranopia':
    case 'protanopia':
    case 'tritanopia':
      return comoDaltonismo(hex, contexto)
    case 'silhueta':
      return '#0F1A33'
    default:
      return hex
  }
}

/** Os céus e chãos dos contextos de jogo (os do canvas). */
export const CONTEXTO_CENARIO: Record<'dia' | 'noite', { ceu: string; chao: string }> = {
  dia: { ceu: '#BFE3FF', chao: '#7BC67E' },
  noite: { ceu: '#1B2540', chao: '#2E3B5C' },
}

/** O mínimo que o canvas pede para "aparece na fase" (contraste com o céu). */
export const CONTRASTE_MINIMO = 3
