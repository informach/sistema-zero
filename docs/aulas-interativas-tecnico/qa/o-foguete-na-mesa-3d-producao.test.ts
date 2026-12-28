import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'o-foguete-na-mesa-3d'
const medidas: Record<string, [number, number, number, number]> = ler(
  'scripts/cursos/estudio/explorador-medidas.json',
)[slug]
type Ponto = { duracao: number; x: number; y: number; em: number }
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

const parte = (n: number): { pecas: Peca[]; som: { efeitos: { em: number; efeito: string }[] } } =>
  ler(`art/aulas/receitas/${curso}/${curso}-a07-p0${n}.json`)
const duasVezes = (lista: string[]) => [
  ...lista,
  'botao-rodar',
  ...lista,
  'botao-rodar',
  'botao-verificar',
]
const toques: Record<number, string[]> = {
  2: duasVezes([
    'personagem-foguete',
    'escolhida-quando',
    'pega-um-0',
    'escolhida-mover',
    'pega-um-1',
    'campo-alturas',
    'item-alturas-4',
    'campo-sobe',
    'item-sobe-1',
  ]),
  3: duasVezes(['escolhida-mover', 'pega-dois-2', 'botao-comeco', 'campo-passos', 'item-passos-3']),
  4: duasVezes([
    'escolhida-mover',
    'pega-tres-3',
    'campo-volta',
    'item-volta-5',
    'campo-desce',
    'item-desce-1',
  ]),
}
describe('O foguete na mesa 3D', () => {
  test('o avião da Debinha sobe antes da caixa, atravessa no alto e desce perto da bandeira', () => {
    const { pecas } = parte(1)
    const aviao = pecas.find((p) => p.id.startsWith('aviao-'))!
    const caixa = pecas.find((p) => p.id.startsWith('pacote-'))!
    const [sobe, anda, desce] = aviao.mover!
    expect(sobe!.x + 226).toBeLessThan(caixa.x)
    expect(sobe!.y + 158).toBeLessThan(caixa.y)
    expect(anda!.y).toBe(sobe!.y)
    expect(anda!.x).toBeGreaterThan(caixa.x + 270)
    expect(desce!.x).toBe(anda!.x)
    expect(desce!.y).toBeGreaterThan(anda!.y)
  })
  test('as seis direções aparecem em sequência e a contagem começa na casa seguinte', () => {
    expect(
      parte(2)
        .pecas.filter((p) => p.id.startsWith('halo-seta'))
        .map((p) => p.arte.split('-').at(-1)),
    ).toEqual(['direita', 'esquerda', 'frente', 'tras', 'subir', 'descer'])
    expect(parte(3).pecas.filter((p) => p.id.startsWith('halo-numero'))).toHaveLength(8)
  })
  test('na travessia há espaço entre o foguete e a estrela. No pouso as duas figuras ficam na mesma altura', () => {
    for (const n of [2, 3, 4]) {
      const { pecas } = parte(n)
      const voos = pecas.filter(
        (p) =>
          p.id.startsWith('ator-foguete') &&
          p.mover?.filter((v) => v.duracao === 0.36).length === 2 * (n - 1) + (n > 2 ? 2 : 0),
      )
      expect(voos).toHaveLength(2)
      for (const voo of voos) {
        const pts = voo.mover!.filter((v) => v.duracao === 0.36)
        const saida = voo.mover!.length === pts.length ? voo : voo.mover![0]!
        expect(pts[1]!.y).toBeLessThan(saida.y - 104 * voo.escala)
        if (n < 3) continue
        const estrela = pecas.find(
          (p) =>
            p.id.startsWith('ator-estrela') && p.id.endsWith(voo.id.slice('ator-foguete'.length)),
        )!
        expect(pts[5]!.y + 110 * voo.escala).toBeLessThan(estrela.y)
        expect(pts[5]!.x).toBeCloseTo(estrela.x, 0)
        if (n === 4) {
          expect(pts[7]!.y).toBeCloseTo(estrela.y - 10 * voo.escala, 0)
          expect(pts[7]!.x).toBeLessThan(estrela.mover!.at(-1)!.x)
        }
      }
    }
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
