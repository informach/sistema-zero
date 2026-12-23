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
  mover?: { em: number; duracao: number; x: number; y: number }[]
}
type Receita = {
  pecas: Peca[]
  camera: {
    compor: { ids: string[]; ocultar?: boolean }[]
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
    curso + '-a06-p0' + parte + '.json',
  )
  return JSON.parse(readFileSync(caminho, 'utf8'))
}

// Pontos de toque nos controles medidos no Estúdio de 1280 × 800 e na moldura do aluno.
const alvo = {
  mesa: [202, 153],
  laranja: [65, 470],
  azul: [65, 262],
  rosa: [65, 366],
  verde: [65, 574],
  amarela: [65, 158],
  primeiro: [183, 129],
  segundo: [183, 233],
  terceiro: [183, 337],
  iniciar: [765, 199],
  arrastar: [214, 383],
  dois: [365, 219],
  repetir: [310, 321],
  estrela: [820, 604],
  andar: [206, 528],
  ganhar: [206, 593],
  gato: [756, 604],
  um: [635, 179],
  tres: [654, 282],
  praia: [1097, 604],
  verificar: [1130 + 136 * 0.76, 829 + 32 * 0.72],
  enviar: [1236, -20],
  confirmar: [855, 606],
} as const
const caminho = ['mesa', 'laranja', 'primeiro', 'azul', 'primeiro', 'iniciar'] as const
const pulo = ['arrastar', 'dois', 'repetir', 'iniciar'] as const
const contato = ['estrela', 'amarela', 'segundo', 'azul', 'primeiro', 'iniciar'] as const
const premio = ['andar', 'verde', 'primeiro', 'iniciar'] as const
const som = ['ganhar', 'rosa', 'primeiro', 'iniciar'] as const
const fim = ['gato', 'amarela', 'terceiro', 'verde', 'segundo'] as const
const festa = ['um', 'tres', 'iniciar'] as const
const sequencias: [number, (keyof typeof alvo)[]][] = [
  [2, [...caminho, ...caminho, 'verificar']],
  [3, ['azul', 'segundo', 'iniciar', ...pulo, 'azul', 'segundo', ...pulo, 'verificar']],
  [4, ['iniciar', ...contato, ...contato, 'verificar']],
  [5, [...premio, ...premio, 'verificar']],
  [6, [...som, ...som, 'verificar']],
  [7, ['iniciar', ...fim, 'iniciar', ...festa, ...fim, ...festa, 'verificar']],
  [8, ['praia', 'iniciar', 'praia', 'iniciar', 'enviar', 'confirmar']],
]
describe('Pega três estrelas!', () => {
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
  test('a mesa persiste na volta da demonstração e sai nos planos individuais', () => {
    for (const parte of [2, 3, 4, 5, 6, 7, 8]) {
      const { pecas, camera } = ler(parte)
      const moldura = pecas.find((p) => p.id.startsWith('moldura-'))!
      for (const plano of camera) {
        if ((plano.de ?? 0) < (moldura.de ?? 0)) continue
        const oculta = plano.compor.some((g) => g.ocultar && g.ids.includes(moldura.id))
        const individual =
          plano.plano === 'medio-da-professora' ||
          (parte === 8 && (plano.de ?? 0) >= 19.39 && (plano.de ?? 0) < 32.19)
        expect(oculta, parte + ' · ' + plano.alvo).toBe(individual)
      }
    }
  })
  test('depois do toque, cada encontro move a estrela e soma um ponto antes da festa', () => {
    const { pecas } = ler(1)
    const toque = pecas.find((p) => p.id.startsWith('toque') && p.id.endsWith('-2'))!
    const estrela = pecas.find((p) => p.id === 'ator-estrela1-2')!
    expect(estrela.mover).toHaveLength(3)
    const festa = pecas.find((p) => p.id === 'ator-festa-2')!
    for (const [i, m] of estrela.mover!.entries()) {
      const ponto = pecas.find((p) => p.id === 'ator-ponto1-' + (i + 1) + '-2')!
      expect(m.em).toBeGreaterThan(toque.de)
      expect(m.x).toBeGreaterThan(estrela.x)
      expect(ponto.de).toBeGreaterThan(m.em)
      expect(ponto.de).toBeLessThan(festa.de)
    }
  })
  test('a retomada usa o palco antes de abrir a mesa e respeita o placar de cada etapa', () => {
    for (const [n, cena, de, ate, passos] of [
      [3, 1, 1.5, 3.75, 2],
      [4, 3, 15, 17, 1],
      [5, 1, 1.5, 4.6, 3],
      [6, 1, 1.5, 4.6, 3],
    ] as const) {
      const { pecas, camera } = ler(n)
      const gato = pecas.find((p) => p.id === 'ator-gato-' + cena)!
      const avancos = gato.mover!.filter(
        (m) => m.em >= de - 1.5 && m.em < ate - 1.5 && m.x > gato.x && m.duracao >= 0.3,
      )
      expect(avancos).toHaveLength(passos)
      for (const m of avancos) {
        const plano = camera.find((c) => (c.de ?? 0) <= m.em && (c.ate ?? Infinity) > m.em)!
        expect(plano.zoom).toBeGreaterThan(2)
        expect(Math.abs(m.x - plano.centroX) * plano.zoom).toBeLessThan(960)
      }
      expect(pecas.filter((p) => p.id.startsWith('ator-previa-'))).toHaveLength(n === 6 ? 3 : 0)
    }
  })
  test('Helena abre cada aula no centro', () => {
    for (const n of [1, 4, 7]) {
      const plano = ler(n).camera[0]!
      expect(plano.alvo).toBe('helena')
      expect(plano.centroX).toBe(960)
      expect(plano.plano).toBe('medio-da-professora')
    }
  })
  test('a mão acompanha Pular até o encaixe nas duas demonstrações', () => {
    const { pecas } = ler(3)
    for (const n of [1, 2]) {
      const p = pecas.find((x) => x.id === 'bloco-pular-' + n)!
      const m = p.mover![0]!
      expect(m.y).toBeLessThan(p.y)
      const mao = pecas.find((x) => x.id === 'mao-' + n)!
      expect(mao.mover!.some((x) => x.em === m.em && x.duracao === m.duracao)).toBe(true)
    }
  })
  test('três palmas com a criança e festa após um ou três pontos', () => {
    expect(ler(6).gestos.filter((g) => g.pose === 'palma' && g.junto)).toHaveLength(3)
    const pontos = ler(7).pecas.filter((p) => p.id.startsWith('ator-ponto'))
    for (const [cena, n] of [
      [3, 1],
      [4, 3],
      [5, 3],
    ] as const) {
      const festa = ler(7).pecas.find((p) => p.id === 'ator-festa-' + cena)!
      expect(pontos.filter((p) => p.id.endsWith('-' + cena) && p.de < festa.de)).toHaveLength(n)
    }
  })
  test('a praia só aparece no palco com a bandeira', () => {
    const { pecas } = ler(8)
    for (const p of pecas.filter((p) => p.id.startsWith('cena-praia-'))) {
      expect(pecas.some((q) => q.id.startsWith('selo-jogo-') && q.de === p.de)).toBe(true)
    }
  })
})
