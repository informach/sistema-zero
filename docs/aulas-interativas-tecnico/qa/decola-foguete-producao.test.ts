import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'decola-foguete'
const medidas: Record<string, [number, number, number, number]> = ler(
  'scripts/cursos/estudio/explorador-medidas.json',
)[slug]
type Ponto = { x: number; y: number; em: number }
type Peca = {
  id: string
  arte: string
  ate?: number
  de: number
  escala: number
  x: number
  y: number
  mover?: Ponto[]
}
type Gesto = { ator: string; pose: string; em: number }
const parte = (
  n: number,
): { pecas: Peca[]; gestos: Gesto[]; som: { efeitos: { em: number; efeito: string }[] } } =>
  ler(`art/aulas/receitas/${curso}/${curso}-a05-p0${n}.json`)
const grupo = (quem: string, evento: string, efeito: string) => [
  'personagem-' + quem,
  'escolhida-quando',
  'pega-' + evento,
  'escolhida-jeito',
  'pega-' + efeito,
]
const apaga = [...grupo('lampada', 'um-0', 'um-1'), 'campo-luz', 'item-luz-1', 'botao-rodar']
const testa = ['botao-rodar', 'luz']
const acende = [...grupo('lampada', 'dois-2', 'dois-3'), ...testa]
const reage = grupo('passaro', 'tres-4', 'tres-5')
for (const [sufixo, [x, y, k]] of [
  ['', medidas.cena!],
  ['-teste', medidas['cena-palco-teste']!],
] as const) {
  for (const [nome, i, j] of [
    ['luz', 1, 1],
    ['foguete', 4, 3],
  ] as const)
    medidas[slug + '-' + nome + sufixo] = [
      x + (((i + 0.5) * 1180) / 6 - 55) * k,
      y + ((j + 0.5) * 150 - 54) * k,
      110 * k,
      110 * k,
    ]
}
medidas[slug + '-rolar'] = [610, 690, 56, 60]
medidas[slug + '-borda'] = [180, 179, 96, 74]
const decide = [
  'personagem-foguete',
  'escolhida-quando',
  'pega-quatro-6',
  'escolhida-repetir-e-decidir',
  'pega-quatro-7',
  'escolhida-mover',
  'pega-quatro-8',
  'campo-seta',
  'item-seta-2',
  'campo-casas',
  'item-casas-2',
  'botao-rodar',
  'luz',
  'foguete',
]
const repete = [
  'personagem-passaro',
  'escolhida-quando',
  'pega-cinco-9',
  'escolhida-repetir-e-decidir',
  'pega-cinco-10',
  'escolhida-mover',
  'pega-cinco-11',
  'botao-rodar',
  'luz-teste',
]
const mude = ['campo-altura', 'item-altura-1', 'botao-rodar', 'luz-teste', 'foguete-teste']
const toques: Record<number, string[]> = {
  5: ['luz', ...decide, ...decide, 'botao-verificar'],
  6: [...repete, ...repete, 'botao-verificar'],
  7: [
    ...mude,
    'rolar',
    'borda',
    'escolhida-repetir-e-decidir',
    'pega-extra-12',
    'campo-cond',
    'item-cond-1',
    'escolhida-som',
    'pega-extra-13',
    'botao-rodar',
    'foguete-teste',
    'luz-teste',
    'foguete-teste',
    ...mude,
    'botao-enviar',
    'botao-confirmar',
  ],
  2: [...apaga, ...apaga, 'botao-verificar'],
  3: [...testa, ...acende, ...acende, 'botao-verificar'],
  4: [...testa, ...reage, ...testa, ...reage, 'campo-cara', ...testa, 'botao-verificar'],
}
describe('Decola, foguete! • o que se vê no palco', () => {
  test('a lâmpada só volta a acender com o segundo grupo e o pássaro só sorri com o terceiro', () => {
    for (const n of [2, 3, 4]) {
      const { pecas } = parte(n)
      const sorrisos = pecas.filter((p) => p.arte.endsWith('decola-feliz'))
      expect(sorrisos).toHaveLength(n === 4 ? 2 : 0)
      const noites = pecas.filter((p) => p.arte.endsWith('decola-sombra'))
      expect(noites).toHaveLength(n === 2 ? 2 : 3)
      for (const s of sorrisos) expect(noites.some((p) => p.ate === s.de)).toBe(true)
    }
  })
  test('o foguete sobe três casas antes da mudança e duas depois. No escuro, só avisa', () => {
    const { pecas, som } = parte(7)
    const voos = pecas
      .filter((p) => p.arte.endsWith('ator-foguete'))
      .flatMap((p) =>
        (p.mover ?? [])
          .filter((v) => v.y < p.y)
          .map((v) => Math.round((p.y - v.y) / (150 * p.escala))),
      )
    expect(voos).toEqual([1, 2, 3, 1, 2, 1, 2, 1, 2])
    const palmas = som.efeitos.filter((e) => e.efeito === 'palma-do-jogo')
    expect(palmas).toHaveLength(1)
    expect(
      pecas.some(
        (p) => p.arte.endsWith('decola-sombra') && p.de < palmas[0]!.em && p.ate! > palmas[0]!.em,
      ),
    ).toBe(true)
  })
  for (const [n, lista] of Object.entries(toques))
    test(`parte ${n} • cada toque acerta o personagem, o bloco ou o botão indicado`, () => {
      const pontos = parte(Number(n))
        .pecas.filter((p) => p.id.startsWith('toque'))
        .flatMap((p) =>
          [{ x: p.x, y: p.y, em: p.de }, ...(p.mover ?? []).filter((v) => v.y < 1080)].map((v) => ({
            em: v.em,
            x: (v.x + 60 * p.escala - 700) / 0.8,
            y: (v.y + 60 * p.escala - 124) / 0.8,
          })),
        )
        .sort((a, b) => a.em - b.em)
      expect(pontos).toHaveLength(lista.length)
      for (const [i, nome] of lista.entries()) {
        const [x, y, w, h] = medidas[`${slug}-${nome}`]!
        const p = pontos[i]!
        expect({
          nome,
          dentro: p.x >= x && p.x <= x + w && p.y >= y && p.y <= y + h,
        }).toEqual({ nome, dentro: true })
      }
    })
})
