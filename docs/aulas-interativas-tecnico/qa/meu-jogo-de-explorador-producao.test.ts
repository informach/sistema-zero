import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'meu-jogo-de-explorador'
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
  ler(`art/aulas/receitas/${curso}/${curso}-a08-p0${n}.json`)

const forma = [
  'Formas',
  'Bola',
  'folha-formas',
  ...Array(5).fill('Maior'),
  'Balde',
  'Amarelo',
  'folha-balde',
  'Carinhas',
  'Bichinho',
]
for (const [nome, v] of Object.entries(ler('scripts/cursos/estudio/pinta-explorador-medidas.json')))
  medidas[slug + '-' + nome] = v as (typeof medidas)[string]
const [x, y, k] = medidas.cena!
for (let i = 0; i < 5; i++)
  medidas[slug + '-gato-' + i] = [x + k * (196.67 * (i + 0.5) - 55), y + 320 * k, 110 * k, 114 * k]
const duas = (seq: string[]) => [...seq, ...seq, 'botao-verificar']
const toques: Record<number, string[]> = {
  2: [...forma, 'Feliz', 'Pronto!', ...forma, 'Pronto!', 'Enviar meu desenho', 'Enviar'],
  3: duas([
    'personagem-meu-heroi',
    'escolhida-quando',
    'pega-um-0',
    'escolhida-mover',
    'pega-um-1',
    'botao-rodar',
    'gato-0',
  ]),
}
describe('Meu jogo de explorador', () => {
  test('Na primeira aula Pingo encosta na estrela e ambos continuam visíveis', () => {
    const { pecas } = parte(3)
    for (const i of [1, 2]) {
      const p = pecas.find((q) => q.id === 'ator-pingo-' + i)!
      const star = pecas.find((q) => q.id === 'ator-estrela-' + i)!
      const fim = p.mover![0]!
      expect(fim.x).toBeGreaterThan(p.x)
      expect(fim.y).toBe(star.mover![0]!.y)
      expect((star.mover![0]!.x - fim.x) / p.escala).toBeCloseTo(94, 0)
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
