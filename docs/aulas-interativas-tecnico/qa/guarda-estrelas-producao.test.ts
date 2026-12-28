import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'guarda-estrelas'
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
const parte = (n: number): { pecas: Peca[]; gestos: Gesto[] } =>
  ler(`art/aulas/receitas/${curso}/${curso}-a04-p0${n}.json`)
const [left, top, escala] = medidas.cena!
for (const [quem, coluna] of [
  ['estrela', 3],
  ['passaro', 5],
] as const)
  medidas[`${slug}-${quem}`] = [
    left + (((coluna + 0.5) * 1180) / 6 - 55) * escala,
    top + (1.5 * 150 - 54) * escala,
    110 * escala,
    110 * escala,
  ]
const grupo = (quem: string, evento: string, efeito: string) => [
  'personagem-' + quem,
  'escolhida-quando',
  'pega-' + evento,
  'escolhida-cena',
  'pega-' + efeito,
  'botao-rodar',
]
const sobe = grupo('estrela', 'um-0', 'um-1')
const desce = grupo('passaro', 'dois-2', 'dois-3')
const joga = ['estrela', 'estrela', 'passaro']
// Começar com acrescenta uma linha acima do palco. As casas ficam menores.
const [x0, y0, e] = medidas['cena-inicial']!
for (const [nome, i, j] of [
  ['alvo', 3, 1],
  ['ave', 5, 1],
  ['gato', 1, 2],
] as const)
  medidas[slug + '-' + nome] = [
    x0 + (((i + 0.5) * 1180) / 6 - 55) * e,
    y0 + ((j + 0.5) * 150 - 54) * e,
    110 * e,
    110 * e,
  ]
medidas[slug + '-sobe'] = [588, 650, 60, 60]
medidas[slug + '-desce'] = [588, 274, 60, 60]
medidas[slug + '-som-na-mesa'] = [149, 497, 248, 85]
const inicio = [
  'personagem-gato',
  'escolhida-quando',
  'pega-tres-4',
  'escolhida-cena',
  'pega-tres-5',
  'campo-inicio',
  'item-inicio-1',
  'botao-rodar',
]
const festa = [
  'personagem-gato',
  'escolhida-quando',
  'pega-quatro-6',
  'campo-meta',
  'item-meta-2',
  'escolhida-som',
  'pega-quatro-7',
  'botao-rodar',
  'alvo',
  'alvo',
]
const fim = ['sobe', 'som-na-mesa', 'escolhida-cena', 'pega-cinco-8', 'botao-rodar', 'alvo', 'alvo']
const muda = ['campo-perda', 'item-perda-1', 'botao-rodar', 'alvo']
const extra = [
  'personagem-gato',
  'escolhida-quando',
  'pega-extra-9',
  'escolhida-cena',
  'pega-extra-10',
  'botao-rodar',
  'alvo',
  'gato',
]
const toques: Record<number, string[]> = {
  4: ['estrela', 'passaro', ...inicio, ...inicio, 'botao-verificar'],
  5: [...festa, ...festa, 'botao-verificar'],
  6: ['alvo', 'alvo', 'ave', ...fim, 'ave', 'botao-rodar', ...fim, 'botao-verificar'],
  7: ['desce', ...muda, 'ave', ...extra, ...muda, 'alvo', 'botao-enviar', 'botao-confirmar'],
  2: [...sobe, 'estrela', 'estrela', ...sobe, 'estrela', 'botao-verificar'],
  3: ['estrela', 'estrela', 'estrela', ...desce, ...joga, ...desce, ...joga, 'botao-verificar'],
}
describe('Guarda-estrelas • do mural ao placar', () => {
  test('a criança vê os dois acertos até a hora de responder', () => {
    const { pecas } = parte(1)
    const bolas = pecas.filter((p) => p.id.startsWith('ator-bola'))
    const mural = pecas.filter((p) => p.id.startsWith('halo-papel'))
    expect(bolas).toHaveLength(3)
    expect(mural).toHaveLength(2)
    expect(mural[1]!.ate!).toBeGreaterThan(bolas[2]!.ate! + 3)
    expect(pecas.find((p) => p.id.startsWith('halo-devolve'))!.de).toBe(mural[1]!.ate!)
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
