/** Faísca, Matemática 9. Gere os dois planos de atividade com
 * bun scripts/cursos/estudio/arte-semente.ts antes de montar o EdiSVG.
 * A posição das figuras e os dias vêm do jogo, sem carregar a solução.
 */
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { A3_AULAS } from '../../../packages/core/src/activity-games/explorador/a3-aulas'
import type { Traco } from '../../../packages/member-shell/src/components/activity-library/games/explorador/a3-comum'
import {
  CANTEIRO,
  FIGURA,
  SOL,
} from '../../../packages/member-shell/src/components/activity-library/games/explorador/a3-semente-arte'

const ordem = A3_AULAS[9]?.[0]?.config
const semana = A3_AULAS[9]?.[1]?.config
if (
  ordem?.mechanic !== 'aula_semente' ||
  !ordem.figuras ||
  semana?.mechanic !== 'aula_semente' ||
  semana.dias !== 7
)
  throw Error('Confira a atividade da semente antes de gerar as artes.')
const pasta = resolve(import.meta.dir, '../../../art/aulas/estudio')
const quadro = (nome: string, altura: number, conteudo: string) =>
  writeFileSync(
    resolve(pasta, `faisca-mat-dias-${nome}.svg`),
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 ${altura}">${conteudo}</svg>\n`,
  )
const grupo = (x: number, y: number, k: number, conteudo: string) =>
  `<g transform="translate(${x} ${y}) scale(${k})">${conteudo}</g>`
const caixa = (x: number, y: number, w: number, h: number, r: number, cor = 'white') =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${cor}"/>`
const tracos = (t: readonly Traco[]) =>
  t
    .map(
      ([d, fill = 'none', stroke = 'none', k = 0]) =>
        `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${k}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join('')
const linha = (n: number, fn: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => fn(i)).join('')
const seta = tracos([['M4 32H53M34 13L53 32L34 51', 'none', '#6d3bf5', 9]])
const numeros = [
  'M7 23L25 7V67',
  'M4 21C10 -4 50 3 39 29L4 66H43',
  'M4 12C35 -5 54 24 23 34C53 30 50 80 5 63',
  'M30 6L3 48H44M35 28V68',
  'M41 7H10L6 35C50 15 56 76 8 65',
  'M36 6C10 6 -9 66 22 67A17 17 0 1 0 7 42',
  'M4 7H43L16 66',
]
const fundo = '#f6f3ff'
const vagas = linha(3, (i) =>
  grupo(
    180 + 310 * i,
    14,
    1,
    caixa(0, 0, 220, 220, 30) +
      '<rect x="9" y="9" width="202" height="202" rx="24" fill="none" stroke="#c0b2ee" stroke-width="5" stroke-dasharray="14 10"/>' +
      linha(
        i + 1,
        (j) => `<circle cx="${110 - 15 * i + 30 * j}" cy="257" r="11" fill="#6d3bf5"/>`,
      ) +
      (i < 2 ? grupo(235, 75, 1, seta) : ''),
  ),
)
const figuras = ordem.figuras
  .map((fig, i) =>
    grupo(
      188 + 310 * i,
      320,
      1,
      caixa(0, 8, 204, 204, 26, '#b9c6d9') +
        caixa(0, 0, 204, 204, 26) +
        grupo(8, 8, 1.88, tracos(FIGURA[fig])),
    ),
  )
  .join('')
quadro(
  'jogo',
  560,
  caixa(0, 0, 1200, 560, 42, fundo) + vagas + caixa(100, 301, 1000, 4, 2, '#e5e0f7') + figuras,
)
const dias = numeros
  .map((d, i) => {
    const dia = i + 1
    const cena =
      dia === semana.plantio ? FIGURA.plantar : dia === semana.broto ? FIGURA.broto : CANTEIRO
    const borda = dia === semana.plantio ? '#c98a5e' : dia === semana.broto ? '#0f9a55' : '#c0b2ee'
    return grupo(
      48 + 160 * i,
      48,
      1,
      caixa(-4, -4, 152, 288, 29, borda) +
        caixa(0, 0, 144, 275, 26) +
        grupo(21, 12, 0.54, tracos([[d, 'none', '#3a1a9e', 11]])) +
        grupo(78, 5, 0.51, tracos(SOL)) +
        grupo(8, 62, 1.28, tracos(cena)),
    )
  })
  .join('')
quadro('semana', 380, caixa(0, 0, 1200, 380, 42, fundo) + dias)
