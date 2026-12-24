import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

type Peca = {
  id: string
  arte: string
  x: number
  y: number
  escala: number
  de?: number
  ate?: number
  seca?: boolean
  mover?: { em: number; duracao: number; x: number; y: number }[]
}
type Plano = {
  compor: { ids: string[]; ocultar?: boolean }[]
  alvo: string
  zoom: number
  de?: number
  ate?: number
  plano: string
  centroX: number
  centroY: number
}
type Receita = {
  pecas: Peca[]
  camera: Plano[]
  gestos: { ator: string; em: number; segundos: number; pose: string; junto?: boolean }[]
  som: { efeitos: { em: number; efeito: string }[] }
  dialogos?: { ator: string; fala: string }[]
  tratamentoVoz: { tempos: [number, number][] }
}
const ler = (parte: number): Receita =>
  JSON.parse(
    readFileSync(
      resolve(
        import.meta.dir,
        '../../../art/aulas/receitas',
        curso,
        `${curso}-a07-p0${parte}.json`,
      ),
      'utf8',
    ),
  )

// Pontos de toque medidos no Estúdio de 1280 × 800, na mesa que a criança recebe em cada aula.
const alvo = {
  mesa: [202, 153],
  amarela: [65, 158],
  azul: [65, 262],
  roxa: [65, 366],
  rosa: [65, 470],
  verde: [65, 574],
  primeiro: [180, 131],
  segundo: [180, 235],
  terceiro: [180, 335],
  numero: [449, 235],
  dois: [335, 338],
  pular: [189, 692],
  palma: [320, 482],
  sino: [320, 585],
  gato: [1018, 384],
  iniciar: [765, 199],
  verificar: [1233, 852],
  enviar: [1236, -20],
  confirmar: [855, 606],
} as const
const andar = ['mesa', 'azul', 'primeiro'] as const
const duas = ['numero', 'dois', 'iniciar'] as const
const premio = ['amarela', 'terceiro', 'verde', 'primeiro', 'rosa', 'primeiro', 'iniciar'] as const
const toque = ['amarela', 'segundo', 'azul', 'segundo', 'iniciar', 'gato'] as const
const sequencias: [number, (keyof typeof alvo)[]][] = [
  [2, [...andar, 'iniciar', ...duas, ...andar, ...duas, 'verificar']],
  [3, ['iniciar', ...premio, ...premio, 'verificar']],
  [4, ['iniciar', 'gato', ...toque, 'gato', ...toque, 'verificar']],
  [
    5,
    [
      ...['iniciar', 'gato', 'pular', 'roxa', 'primeiro', 'iniciar', 'gato'],
      ...['palma', 'sino', 'azul', 'iniciar', 'enviar', 'confirmar'],
    ] as (keyof typeof alvo)[],
  ],
]
const planoEm = (r: Receita, em: number) =>
  r.camera.find((c) => (c.de ?? 0) <= em + 0.001 && (c.ate ?? Infinity) > em + 0.001)!
const visivel = (r: Receita, p: Peca, em: number) =>
  (p.de ?? 0) <= em &&
  (p.ate ?? Infinity) > em &&
  !planoEm(r, em).compor.some((g) => g.ocultar && g.ids.includes(p.id))

describe('Meu jogo na mesa 3D', () => {
  for (const [parte, ordem] of sequencias) {
    test(`toques, ordem e enquadramento na parte ${parte}`, () => {
      const r = ler(parte)
      const tela = r.pecas.find((p) => p.id.startsWith('moldura-'))!
      const toques = r.pecas.filter((p) => p.id.startsWith('toque')).sort((a, b) => a.de! - b.de!)
      expect(toques.length).toBe(ordem.length)
      for (const [i, p] of toques.entries()) {
        const [x, y] = alvo[ordem[i]!]
        const cx = p.x + 60 * p.escala
        const cy = p.y + 60 * p.escala
        expect(Math.abs((cx - tela.x) / tela.escala - 37 - x), ordem[i]).toBeLessThan(6)
        expect(Math.abs((cy - tela.y) / tela.escala - 77 - y), ordem[i]).toBeLessThan(6)
        const plano = planoEm(r, p.de!)
        expect(Math.abs(cx - plano.centroX) * plano.zoom, ordem[i]).toBeLessThan(960)
        expect(Math.abs(cy - plano.centroY) * plano.zoom, ordem[i]).toBeLessThan(540)
      }
    })
  }
  test('Helena abre cada aula sozinha e no centro', () => {
    for (const n of [1, 4]) {
      const r = ler(n)
      const plano = r.camera[0]!
      expect([plano.alvo, plano.plano, plano.centroX]).toEqual([
        'helena',
        'medio-da-professora',
        960,
      ])
      const soltas = r.pecas.filter((p) => !p.id.startsWith('fundo') && visivel(r, p, 0.1))
      expect(soltas.map((p) => p.id)).toEqual([])
    }
  })
  test('a parte 1 mostra o jogo pronto rodando inteiro e devolve o começo para a criança', () => {
    const r = ler(1)
    const [verde, gato] = r.pecas
      .filter((p) => p.id.startsWith('toque'))
      .map((p) => p.de!)
      .sort((a, b) => a - b)
    const efeitos = (nome: string) =>
      r.som.efeitos.filter((s) => s.efeito === nome).map((s) => s.em)
    // A bandeira, três passos, a estrela no placar e a palma. Só depois, o toque no gato e o pulo.
    const passos = efeitos('passo').filter((em) => em > verde! && em < gato!)
    expect(passos).toHaveLength(3)
    const [palma] = efeitos('palma-do-jogo')
    expect(palma).toBeGreaterThan(passos[2]!)
    expect(palma).toBeLessThan(gato!)
    const ponto = r.pecas.find((p) => p.id.startsWith('ator-ponto'))!
    const vez = r.camera.at(-1)!.de!
    expect(r.pecas.some((p) => p.arte.endsWith('gato-pula-1') && p.de! > gato!)).toBe(true)
    expect(visivel(r, ponto, gato!)).toBe(true)
    expect(visivel(r, ponto, vez + 0.1)).toBe(false)
  })
  test('o gato anda e pula com as poses do modelo da mesa e para ao lado da estrela', () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const { pecas } = ler(n)
      const artes = new Set(pecas.map((p) => p.arte.replace('faisca-cv-mesa-', '')))
      for (const pose of ['gato', 'gato-anda-1', 'gato-anda-2', 'gato-anda-3', 'estrela'])
        expect(artes.has(pose), `parte ${n}: ${pose}`).toBe(true)
      expect(artes.has('gato-pula-1')).toBe([1, 4, 5].includes(n))
      expect(artes.has('gato-feliz')).toBe(n === 5)
      // A estrela só sai do meio da casa quando o gato chega.
      expect(pecas.some((p) => p.arte.endsWith('mesa-estrela') && p.mover!.length > 6)).toBe(true)
    }
  })
  test('o placar e o selo voltam ao começo quando a mesa volta para montar', () => {
    for (const n of [2, 3, 4]) {
      const { pecas } = ler(n)
      const selos = pecas.filter((p) => p.id.startsWith('selo-jogo') && p.ate)
      expect(selos.length).toBeGreaterThan(0)
      for (const p of pecas.filter((p) => p.id.startsWith('ator-ponto') && p.de! < selos[0]!.ate!))
        expect(p.ate).toBe(selos[0]!.ate!)
    }
  })
  test('a mudança aparece no palco, e a criança recebe a mesa dela', () => {
    const r = ler(5)
    const sino = r.pecas.find((p) => p.arte.endsWith('mesa-som-sino'))!
    const toca = r.som.efeitos.find((s) => s.efeito === 'sino-do-jogo')!
    expect(visivel(r, sino, toca.em)).toBe(true)
    const vez = r.camera.find((c) => c.plano === 'conjunto' && (c.de ?? 0) > toca.em)!.de! + 0.1
    for (const arte of ['mesa-som-sino', 'bloco-07-cara', 'mesa-comecar-cortado'])
      for (const p of r.pecas.filter((p) => p.arte.endsWith(arte)))
        expect(visivel(r, p, vez), p.id).toBe(false)
    for (const arte of ['bloco-00-comecar', 'bloco-04-som', 'bloco-06-pular'])
      expect(
        r.pecas.some((p) => p.arte.endsWith(arte) && visivel(r, p, vez)),
        arte,
      ).toBe(true)
  })
  test('perto e longe com o corpo e os pulos são feitos junto com a criança', () => {
    const poses = (n: number) =>
      ler(n)
        .gestos.filter((g) => g.junto)
        .map((g) => g.pose)
    expect(poses(1).filter((p) => p === 'abracar')).toHaveLength(2)
    expect(poses(1).filter((p) => p === 'bracos-abertos')).toHaveLength(2)
    expect(poses(4).filter((p) => p === 'pular')).toHaveLength(2)
  })
  test('no corte, nada surge aos poucos: o quarto não pisca atrás da mesa', () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const r = ler(n)
      const cortes = new Set(r.camera.flatMap((c) => c.de ?? []))
      const surgem = r.pecas.filter((p) => p.de && cortes.has(p.de) && !p.seca)
      expect(surgem.map((p) => p.id)).toEqual([])
    }
  })
  test('cada tomada tem as marcas corrigidas pelo som, em ordem', () => {
    for (const n of [1, 2, 3, 4, 5]) {
      const { tempos } = ler(n).tratamentoVoz
      for (const [i, [a, b]] of tempos.entries())
        if (i) {
          expect(a).toBeGreaterThan(tempos[i - 1]![0])
          expect(b).toBeGreaterThan(tempos[i - 1]![1])
        }
    }
  })
})
