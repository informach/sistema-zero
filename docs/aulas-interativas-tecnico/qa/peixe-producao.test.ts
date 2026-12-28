import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'o-peixe-vai-e-volta'
const medidas: Record<string, [number, number, number, number]> = ler(
  'scripts/cursos/estudio/explorador-medidas.json',
)[slug]
type Ponto = { x: number; y: number; em: number }
type Peca = {
  id: string
  arte: string
  de: number
  escala: number
  x: number
  y: number
  mover?: Ponto[]
}
type Gesto = { ator: string; pose: string; em: number }
const parte = (n: number): { pecas: Peca[]; gestos: Gesto[] } =>
  ler(`art/aulas/receitas/${curso}/${curso}-a03-p0${n}.json`)
const inicio = [
  'escolhida-quando',
  'pega-um-0',
  'escolhida-repetir-e-decidir',
  'pega-um-1',
  'escolhida-mover',
  'pega-um-2',
  'botao-rodar',
]
const volta = [
  'escolhida-mover',
  'pega-dois-3',
  'campo-seta',
  'item-seta-1',
  'botao-rodar',
  'botao-rodar',
]
const virar = ['escolhida-jeito', 'pega-tres-4']
const segundoVirar = ['escolhida-jeito', 'pega-tres-5', 'botao-rodar']
const musica = [
  'escolhida-som',
  'pega-quatro-6',
  'escolhida-som',
  'pega-quatro-7',
  'campo-sino',
  'item-sino-2',
  'botao-rodar',
]
const repetir = ['campo-vezes', 'item-vezes-1', 'botao-rodar']
const toques: Record<number, string[]> = {
  2: [...inicio, ...inicio, 'botao-verificar'],
  3: [...volta, ...volta, 'botao-verificar'],
  4: [...virar, 'botao-rodar', ...segundoVirar, ...virar, ...segundoVirar, 'botao-verificar'],
  5: [...musica, ...musica, 'botao-verificar'],
  6: [
    ...repetir,
    'escolhida-jeito',
    'pega-pose-8',
    'campo-pose',
    'item-pose-1',
    'escolhida-jeito',
    'pega-pose-9',
    'botao-rodar',
    ...repetir,
    'botao-enviar',
    'botao-confirmar',
  ],
}
describe('O peixe vai e volta • a demonstração segue o projeto da criança', () => {
  test('a professora e as duas crianças repetem os passos e batem uma única palma no fim', () => {
    const { gestos, pecas } = parte(1)
    const atores = ['helena', 'dede-crianca', 'debinha-crianca']
    const eventos = (id: string) =>
      gestos
        .filter((g) => g.ator === id && ['passo-e-volta', 'palma'].includes(g.pose))
        .map((g) => [g.pose, g.em])
    expect(eventos('helena').map(([p]) => p)).toEqual(['passo-e-volta', 'passo-e-volta', 'palma'])
    for (const id of atores) expect(eventos(id)).toEqual(eventos('helena'))
    const peixe = pecas.filter((p) => p.id.startsWith('ator-peixe') && p.id.endsWith('-6'))
    expect(peixe.filter((p) => p.arte.endsWith('peixe-esquerda'))).toHaveLength(2)
    expect(peixe.at(-1)!.x).toBe(peixe[0]!.x)
    expect(peixe[0]!.mover![0]!.em).toBeGreaterThan(pecas.find((p) => p.id.startsWith('toque'))!.de)
  })
  for (const [n, lista] of Object.entries(toques))
    test(`parte ${n} · cada toque cai sobre o controle demonstrado`, () => {
      const pontos = parte(Number(n))
        .pecas.filter((p) => p.id.startsWith('toque'))
        .sort((a, b) => a.de - b.de)
      expect(pontos).toHaveLength(lista.length)
      for (const [i, nome] of lista.entries()) {
        const [x, y, w, h] = medidas[`${slug}-${nome}`]!
        const p = pontos[i]!
        const a = (p.x + 60 * p.escala - 700) / 0.8,
          b = (p.y + 60 * p.escala - 124) / 0.8
        expect({ nome, dentro: a >= x && a <= x + w && b >= y && b <= y + h }).toEqual({
          nome,
          dentro: true,
        })
      }
    })
  test('ao reabrir a gaveta, a pose que já encaixou fica atrás dela', () => {
    const { pecas } = parte(6)
    const indice = (nome: string) => pecas.findIndex((p) => p.id.startsWith(nome))
    expect(indice('sai-pose-dois')).toBeGreaterThan(-1)
    expect(indice('sai-pose-dois')).toBeLessThan(indice('gaveta-'))
  })
  for (const [clipe, cenas, nome, medida] of [
    [3, [1, 3], 'volta', 'volta-3-sz-cv-andar'],
    [4, [5, 7], 'virar-tres-4', 'tres-4-sz-cv-virar'],
    [4, [5, 7], 'virar-tres-5', 'tres-5-sz-cv-virar'],
    [6, [4], 'pose-dois', 'cauda-8-sz-cv-desenho'],
    [6, [4], 'pose-um', 'pose-9-sz-cv-desenho'],
  ] as const)
    test(`a ponta do dedo acompanha ${nome} até o encaixe`, () => {
      for (const n of cenas) {
        const trilho = (id: string) =>
          parte(clipe).pecas.find((p) => p.id === `${id}-${nome}-${n}`)!.mover!
        const bloco = trilho('sai'),
          mao = trilho('mao')
        const [x, y] = medidas[`${slug}-bloco-${medida}`]!
        expect(bloco.at(-1)!.y).toBeCloseTo(124 + y * 0.8, 1)
        expect(bloco.at(-1)!.x).toBeCloseTo(700 + x * 0.8, 1)
        for (const eixo of ['x', 'y'] as const)
          expect(mao[1]![eixo] - mao[2]![eixo]).toBeCloseTo(bloco[0]![eixo] - bloco[1]![eixo], 1)
      }
    })
})
