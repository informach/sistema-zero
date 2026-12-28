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
const parte = (n: number): { pecas: Peca[]; gestos: Gesto[] } =>
  ler(`art/aulas/receitas/${curso}/${curso}-a05-p0${n}.json`)
const [left, top, escala] = medidas.cena!
medidas[slug + '-luz'] = [
  left + ((1.5 * 1180) / 6 - 55) * escala,
  top + (1.5 * 150 - 54) * escala,
  110 * escala,
  110 * escala,
]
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
const toques: Record<number, string[]> = {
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
