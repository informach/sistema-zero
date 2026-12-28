import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-explorador-cena-viva-videos'

const ler = (caminho: string) =>
  JSON.parse(readFileSync(resolve(import.meta.dir, '../../..', caminho), 'utf8'))
const slug = 'o-resgate-do-sapo'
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
  ler(`art/aulas/receitas/${curso}/${curso}-a06-p0${n}.json`)
const [x, y, k] = medidas.cena!
medidas[slug + '-sapo'] = [x + (1180 / 4 - 55) * k, y + 321 * k, 110 * k, 110 * k]
const chama = [
  'personagem-sapo',
  'escolhida-quando',
  'pega-um-0',
  'escolhida-som',
  'pega-um-1',
  'campo-som',
  'item-som-2',
  'escolhida-cena',
  'pega-um-2',
  'campo-envia',
  'item-envia-2',
]
const recebe = [
  'personagem-robo',
  'escolhida-quando',
  'pega-dois-3',
  'campo-recebe',
  'item-recebe-2',
  'escolhida-som',
  'pega-dois-4',
  'campo-sino',
  'item-sino-1',
]
const encontra = [
  'bloco-sino-4-sz-cv-som',
  'escolhida-mover',
  'pega-tres-5',
  'campo-ate',
  'item-ate-4',
]
const demonstra = (passos: string[]) => [
  ...passos,
  'botao-rodar',
  'sapo',
  ...passos,
  'botao-rodar',
  'sapo',
  'botao-verificar',
]
const toques: Record<number, string[]> = {
  2: demonstra(chama),
  3: demonstra(recebe),
  4: demonstra(encontra),
}
describe('O resgate do sapo • do chamado ao encontro', () => {
  test('o sino só toca depois de receber o coração. O robô só anda depois de Ir até, sem cobrir o sapo', () => {
    for (const n of [2, 3, 4]) {
      const { pecas, som } = parte(n)
      const efeitos = som.efeitos.filter((e) => e.efeito.endsWith('-do-jogo'))
      const teste = n === 2 ? ['bichinho-do-jogo'] : ['bichinho-do-jogo', 'sino-do-jogo']
      expect(efeitos.map((e) => e.efeito)).toEqual([...teste, ...teste])
      const robos = pecas.filter((p) => p.arte.endsWith('ator-robo') && p.mover?.length)
      expect(robos).toHaveLength(n === 4 ? 2 : 0)
      for (const r of robos) {
        const s = pecas.find((p) => p.arte.endsWith('ator-sapo') && p.de === r.de)!
        expect(r.mover!).toHaveLength(4)
        expect((r.mover!.at(-1)!.x - s.mover!.at(-1)!.x) / r.escala).toBeCloseTo(94, 0)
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
