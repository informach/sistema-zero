import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { CURSO_DOS_VIDEOS as curso } from './faixa-faisca-cena-viva-videos'

type Peca = {
  id: string
  x: number
  y: number
  escala: number
  de: number
  ate: number
  mover?: { em: number; duracao: number; y: number }[]
}
type Receita = {
  pecas: Peca[]
  camera: {
    alvo: string
    zoom: number
    de?: number
    ate?: number
    plano: string
    centroX: number
    centroY: number
  }[]
  gestos: { ator: string; em: number; segundos: number; pose: string; junto?: boolean }[]
  esperaViva: boolean
}
function ler(parte: number): Receita {
  const caminho = resolve(
    import.meta.dir,
    '../../../art/aulas/receitas',
    curso,
    curso + '-a05-p0' + parte + '.json',
  )
  return JSON.parse(readFileSync(caminho, 'utf8'))
}

// Pontos de toque nos controles medidos no Estúdio de 1280 × 800 e na moldura do aluno.
const alvo = {
  mesa: [202, 153],
  roxa: [65, 366],
  acender: [183, 233],
  escolha: [300, 219],
  apagada: [350, 321],
  amarela: [65, 158],
  tocar: [183, 233],
  iniciar: [765, 199],
  luz: [1127, 359],
  gato: [820, 604],
  quando: [183, 337],
  azul: [65, 262],
  pular: [183, 129],
  pulo: [200, 587],
  cara: [183, 129],
  menu: [295, 654],
  verificar: [1130 + 136 * 0.76, 829 + 32 * 0.72],
  enviar: [1236, -20],
  confirmar: [855, 606],
} as const
const apagar = ['mesa', 'roxa', 'acender', 'escolha', 'apagada', 'iniciar'] as const
const acender = ['amarela', 'tocar', 'roxa', 'acender', 'iniciar', 'luz'] as const
const pular = ['gato', 'amarela', 'quando', 'azul', 'pular', 'iniciar', 'luz'] as const
const rosto = ['pulo', 'roxa', 'cara'] as const
const sequencias: [number, (keyof typeof alvo)[]][] = [
  [2, [...apagar, ...apagar, 'verificar']],
  [3, [...acender, ...acender, 'verificar']],
  [4, ['iniciar', 'luz', ...pular, ...pular, 'verificar']],
  [
    5,
    [...rosto, 'iniciar', 'luz', 'menu', ...rosto, 'menu', 'iniciar', 'luz', 'enviar', 'confirmar'],
  ],
]
describe('Acende e apaga', () => {
  for (const [parte, ordem] of sequencias) {
    test('toques, ordem e enquadramento na parte ' + parte, () => {
      const { pecas, camera } = ler(parte)
      const tela = pecas.find((p) => p.id.startsWith('moldura-'))!
      const toques = pecas.filter((p) => p.id.startsWith('toque'))
      expect(toques.length).toBe(ordem.length)
      for (const [i, p] of toques.entries()) {
        const [x, y] = alvo[ordem[i]!]
        const cx = p.x + 60 * p.escala,
          cy = p.y + 60 * p.escala
        expect(Math.abs((cx - tela.x) / tela.escala - 37 - x), ordem[i]).toBeLessThan(9)
        expect(Math.abs((cy - tela.y) / tela.escala - 77 - y), ordem[i]).toBeLessThan(9)
        const plano = camera.find((c) => (c.de ?? 0) <= p.de && (c.ate ?? Infinity) > p.de)!
        expect(Math.abs(cx - plano.centroX) * plano.zoom).toBeLessThan(960)
        expect(Math.abs(cy - plano.centroY) * plano.zoom).toBeLessThan(540)
      }
    })
  }
  test('a professora abre as duas aulas e a sala não revela a resposta antes da pausa', () => {
    for (const n of [1, 4]) {
      const inicio = ler(n).camera[0]!
      expect(inicio.alvo).toBe('helena')
      expect(inicio.plano).toBe('medio-da-professora')
      expect(inicio.centroX).toBe(960)
    }
    const { pecas, gestos } = ler(1)
    expect(pecas.find((p) => p.id === 'contorno-achou-1')!.de + 1.5).toBeGreaterThanOrEqual(22.29)
    expect(gestos.some((g) => g.pose === 'cara-preocupada' && g.ator === 'debinha-crianca')).toBe(
      true,
    )
  })
  test('a Debinha faz as duas expressões e brinca junto durante a pausa', () => {
    const { gestos, esperaViva, pecas } = ler(5)
    expect(esperaViva).toBe(true)
    const menina = gestos.filter((g) => g.ator === 'debinha-crianca')
    for (const [tempo, pose] of [
      [10.85, 'cara-surpresa'],
      [13.85, 'cara-feliz'],
      [17.9, 'cara-feliz'],
    ] as const) {
      expect(
        menina.some(
          (g) => g.pose === pose && g.em + 1.5 <= tempo && g.em + g.segundos + 1.5 >= tempo,
        ),
      ).toBe(true)
    }
    expect(
      menina.some(
        (g) =>
          g.pose === 'pular' && g.junto && g.em + 1.5 > 14.13 && g.em + g.segundos + 1.5 < 18.13,
      ),
    ).toBe(true)
    const exemplos = pecas.filter((p) => p.id.startsWith('contorno-exemplo'))
    expect(exemplos).toHaveLength(4)
    expect(exemplos.every((p) => p.ate + 1.5 < 50.97)).toBe(true)
  })
  test('o gato espera a luz e só ganha a carinha depois do pulo', () => {
    for (const n of [3, 4, 5]) {
      const { pecas } = ler(n)
      for (const gato of pecas.filter((p) => p.id.startsWith('ator-gato-'))) {
        const cena = gato.id.split('-').at(-1)
        if (n === 3 || (n === 4 && cena === '2')) {
          expect(gato.mover).toBeUndefined()
          continue
        }
        const noite = pecas.find((p) => p.id === 'ator-noite-' + cena)!
        expect(gato.mover![0]!.em).toBeGreaterThanOrEqual(noite.ate)
        const fim = gato.mover!.at(-1)!
        expect(fim.y).toBeCloseTo(gato.y)
        if (n === 5) {
          const selo = pecas.find((p) => p.id === 'ator-sorriso-' + cena)!
          expect(selo.de).toBeCloseTo(fim.em + fim.duracao, 2)
          expect(selo.de).toBe(gato.ate)
        }
      }
    }
  })
})
