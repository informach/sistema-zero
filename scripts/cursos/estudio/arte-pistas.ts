/** Matemática Faísca 10. Recria as duas rodadas em SVG, sem selecionar peças. */
import { writeFileSync } from 'node:fs'
import { A3_AULAS } from '../../../packages/core/src/activity-games/explorador/a3-aulas'
import type { Traco } from '../../../packages/member-shell/src/components/activity-library/games/explorador/a3-comum'
import {
  CAIXA,
  CARTAO,
  FORMA,
  posicaoPista,
  posicoesPecas,
} from '../../../packages/member-shell/src/components/activity-library/games/explorador/a3-pistas-arte'

const quadro = (x: number, y: number, w: number, h: number, cor: string, r = 28) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${cor}"/>`
const tracos = (x: number, y: number, k: number, lista: readonly Traco[]) =>
  `<g transform="translate(${x} ${y}) scale(${k})">` +
  lista
    .map(
      ([d, c = 'none', s = 'none', w = 0]) =>
        `<path d="${d}" fill="${c}" stroke="${s}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join('') +
  '</g>'
for (const n of [1, 2]) {
  const jogo = A3_AULAS[10]?.[n - 1]?.config
  if (jogo?.mechanic !== 'aula_pistas') throw Error('Revise as pistas antes de montar a aula.')
  const caixa = jogo.pistas.includes('dentro')
  const cartoes = jogo.pistas
    .map((p, i) => {
      const { x, w } = posicaoPista(jogo.pistas.length, i)
      return (
        quadro(x - 4, 124, w + 8, 140, '#ab93ea') +
        quadro(x, 128, w, 124, 'white') +
        tracos(x + w / 2 - 50, 140, 1, CARTAO[p]) +
        quadro(x + w - 70, 163, 54, 54, '#efe7ff', 27) +
        tracos(x + w - 70, 163, 2.25, [
          ['M4 9h4l5-4v14l-5-4H4z', '#6d3bf5'],
          ['M16 8.5c1.6 2 1.6 5 0 7', 'none', '#6d3bf5', 2.2],
        ])
      )
    })
    .join('')
  const pecas = posicoesPecas(jogo.pecas, caixa)
    .map(
      ({ peca, x, y, w }) =>
        (caixa
          ? ''
          : quadro(x - 3, y - 3, w + 6, w + 13, '#c3cde2') + quadro(x, y, w, w, 'white')) +
        tracos(x + 0.08 * w, y + 0.08 * w, 0.0084 * w, FORMA[peca.forma].tracos),
    )
    .join('')
  writeFileSync(
    new URL(`../../../art/aulas/estudio/faisca-mat-pistas-rodada-${n}.svg`, import.meta.url),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1152 552"><g transform="translate(-24 -112)">${quadro(24, 112, 1152, 552, '#f6f3ff') + cartoes + (caixa ? tracos(42, 297, 1, CAIXA) : '') + pecas}</g></svg>\n`,
  )
}
