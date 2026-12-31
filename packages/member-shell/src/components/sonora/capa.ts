import { type Arranjo, pulsosPorTempo, SONORA } from '@sistemazero/core/activity-games/sonora'
import type { AgeBand } from '@sistemazero/core/age-bands/vocabulary'
import { INSTRUMENTOS } from './instrumentos'
import { paleta } from './motor'

/** O papel de parede atrás de cada instrumento: em cima e no chão. */
const CHAO = [
  ['#dfe9ff', '#c9d9ff'],
  ['#fff0d0', '#ffe2a6'],
  ['#dcf5ea', '#bfe9d6'],
  ['#ece4ff', '#d9caff'],
] as const
const ALTURA = 15.5
const n = (x: number) => String(Math.round(x * 10) / 10)

/** Os passos que aparecem na capa: a melodia ou, sem ela, a primeira pista que tem som. */
function passos(p: Arranjo & { band: AgeBand }): (readonly [passo: number, nota: number])[] {
  if (SONORA[p.band].sequencia && !p.partes[0]?.camadas)
    return p.seq.map(([, nota], passo) => [passo, nota])
  for (const canal of [0, 3, 1, 2]) {
    const b = p.partes.find((a) => a.piano?.notes.some((n) => n.track === canal))?.piano
    if (b) {
      const casas = new Set(
        b.notes
          .filter((n) => n.track === canal)
          .map((n) => 8 * Math.floor((n.start * 4) / (b.bars * pulsosPorTempo)) + (n.pitch % 8)),
      )
      return [...casas].map((x) => [x >> 3, x % 8])
    }
  }
  for (const pista of ['mel', 'bass', 'bat', 'fx'] as const) {
    const parte = p.partes.find((a) => a[pista].length)
    if (parte) return parte[pista].map((casa) => [Math.floor(casa / 8), casa % 8])
  }
  return []
}

/**
 * A capa de uma música, desenhada pelas notas dela: cada música fica com a sua, e nada além do que
 * já está guardado é preciso. Mostra o instrumento escolhido e, em cima, os passos em cores.
 */
export function capaDaMusica(p: Arranjo & { band: AgeBand }): string {
  const colunas = SONORA[p.band].sequencia || 16
  const largura = 288 / colunas
  const [parede, chao] = CHAO[p.som] ?? CHAO[0]
  const trilhos = Array.from(
    { length: colunas },
    (_, t) =>
      `<rect x='${n(17.5 + t * largura)}' y='14' width='${n(largura - 3)}' height='124' rx='5' opacity='${t % 8 < 4 ? '.75' : '.5'}'/>`,
  ).join('')
  // Um caminho por cor: a capa cheia continua leve para ir junto com a música.
  const porCor = new Map<number, string>()
  for (const [passo, nota] of passos(p))
    porCor.set(
      nota,
      `${porCor.get(nota) ?? ''}M${n(20 + passo * largura)} ${n(17.5 + (7 - nota) * ALTURA)}h${n(largura - 8)}v8.5h-${n(largura - 8)}z`,
    )
  const notas = [...porCor]
    .map(([nota, d]) => `<path d='${d}' fill='${paleta[nota]}' stroke='${paleta[nota]}'/>`)
    .join('')
  return `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='240' viewBox='0 0 320 240'><rect width='320' height='240' fill='${parede}'/><g fill='#fff'>${trilhos}</g><g stroke-width='5' stroke-linejoin='round'>${notas}</g><path d='M0 176q40-22 80-8t80 0 80 0 80 4v68H0z' fill='${chao}'/><svg x='97' y='134' width='126' height='102' viewBox='0 0 84 68' fill='none'>${INSTRUMENTOS[p.som] ?? INSTRUMENTOS[0]}</svg></svg>`
}

export const emDados = (svg: string) =>
  `data:image/svg+xml,${svg.replace(/[%#<>]/g, encodeURIComponent)}`

/** A capa como imagem: vai com a música para a conta e aparece em Criar sem abrir a música. */
export const capaEmDados = (p: Arranjo & { band: AgeBand }) => emDados(capaDaMusica(p))
