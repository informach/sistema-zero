import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS, clipesDoCurso } from './faixa-explorador-cena-viva-videos'
import { falaLimpa } from './faixa-faisca-cena-viva-videos'

const raiz = resolve(import.meta.dir, '../../..')
const ler = (caminho: string) => JSON.parse(readFileSync(resolve(raiz, caminho), 'utf8'))
const aula1 = clipesDoCurso('cade-o-passaro').slice(0, 3)
const medidas: Record<string, number[]> = ler('scripts/cursos/estudio/explorador-medidas.json')[
  'cade-o-passaro'
]
type Peca = { id: string; arte: string; x: number; y: number; escala: number; de?: number }
const pecas = (parte: number): Peca[] =>
  ler(`art/aulas/receitas/${CURSO_DOS_VIDEOS}/${CURSO_DOS_VIDEOS}-a02-p0${parte}.json`).pecas

// O palco: a casa do cachorro e a do pássaro, na grade de 6 × 4 do desenho de 1180 × 600.
const casa = (coluna: number, linha: number) => {
  const [x, y, k] = medidas.cena as [number, number, number]
  const [w, h] = [(1180 / 6) * k, 150 * k]
  return [x + w * coluna, y + h * linha, w, h]
}
const CACHORRO = casa(1, 2)
const PASSARO = casa(4, 2)
const DO_CACHORRO = [
  'personagem-cachorro',
  'escolhida-quando',
  'pega-um-0',
  'escolhida-som',
  'pega-um-1',
]
const DO_PASSARO = [
  'personagem-passaro',
  'escolhida-quando-passaro',
  'pega-dois-2',
  'escolhida-mover',
  'pega-dois-3',
]
const TOQUES: Record<number, (string | number[])[]> = {
  2: [
    ...DO_CACHORRO,
    'campo-som',
    'item-som-2',
    'botao-rodar',
    CACHORRO,
    ...DO_CACHORRO,
    'campo-som',
    'item-som-2',
    'botao-rodar',
    CACHORRO,
    'botao-verificar',
  ],
  3: [
    PASSARO,
    ...DO_PASSARO,
    'botao-rodar',
    PASSARO,
    CACHORRO,
    ...DO_PASSARO,
    'botao-rodar',
    PASSARO,
    CACHORRO,
    'botao-verificar',
  ],
}

describe('Cadê o pássaro?, aula 1 · da narração até o toque no player', () => {
  test('cada pergunta de pensar tem pausa, e a resposta vem depois dela', () => {
    const pausas = aula1
      .flatMap((c) => c.linhas)
      .filter((l) => l.poses.some(([, , tempo, comVer]) => tempo === 3 && !comVer))
    expect(pausas.length).toBeGreaterThan(0)
    for (const l of pausas) expect(falaLimpa(l.ancora).trim()).toMatch(/\?$/)
  })
  test('no jogo pronto, o pássaro some depois da bandeira e volta na mesma casa', () => {
    const lista = pecas(1)
    const peca = (id: string) => lista.find((p) => p.id.startsWith(id))!
    const [antes, volta] = [peca('ator-passaro-pronto'), peca('ator-passaro-volta')]
    expect([volta.x, volta.y]).toEqual([antes.x, antes.y])
    const [bandeira, cao, ave] = lista.filter((p) => p.id.startsWith('toque')).slice(-3)
    expect(volta.de!).toBeGreaterThan(bandeira!.de! + 1)
    expect(cao!.de!).toBeGreaterThan(volta.de!)
    expect(ave!.de!).toBeGreaterThan(cao!.de!)
    const salto = (volta as Peca & { mover: { em: number; y: number }[] }).mover
    expect(salto[0]!.em).toBeGreaterThan(ave!.de!)
    expect(Math.min(...salto.map((p) => p.y))).toBeLessThan(volta.y - 50)
    expect(salto.at(-1)!.y).toBeCloseTo(volta.y, 1)
  })
  for (const [n, alvos] of Object.entries(TOQUES))
    test(`parte ${n} · toques na ordem e dentro dos controles`, () => {
      // A tela mora em (700, 124) com escala 0,8, e o círculo do toque tem 120 × 120.
      const pontos = pecas(+n)
        .filter((p) => p.id.startsWith('toque'))
        .map((p) => [(p.x + 60 * p.escala - 700) / 0.8, (p.y + 60 * p.escala - 124) / 0.8] as const)
      expect(pontos.length).toBe(alvos.length)
      const fora = alvos.filter((alvo, i) => {
        const [x, y, w, h] = typeof alvo === 'string' ? medidas[`cade-o-passaro-${alvo}`]! : alvo
        const [a, b] = pontos[i]!
        return !(a >= x! && a <= x! + w! && b >= y! && b <= y! + h!)
      })
      expect(fora).toEqual([])
    })
})
