/** As contas puras do Molda do Arquiteto (17/12/2026): referencial, Prever, relações e vistas. */
import { describe, expect, test } from 'bun:test'
import type { ArquitetoRelacao } from '@sistemazero/core/creations/arquiteto-work'
import { ARQUITETO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { createPart } from '../../../../core/model'
import { transformSceneNodes } from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { migrateLegacyModel } from '../../../../scene/migrateLegacy'
import { makeModel } from '../../../../testing/fixtures'
import {
  ARQUITETO_PREVER_PASSO,
  ARQUITETO_STEP,
  arquitetoAplicaSequencia,
  arquitetoAvaliaRelacao,
  arquitetoBounds,
  arquitetoDesfazSequencia,
  arquitetoEixosDirs,
  arquitetoFantasma,
  arquitetoGiroGraus,
  arquitetoHexDaPeca,
  arquitetoMoverDelta,
  arquitetoNaoMostra,
  arquitetoNovoId,
  arquitetoNumero,
  arquitetoNumeros,
  arquitetoOpcoes,
  arquitetoPecasDaCor,
  arquitetoPrevisao,
  arquitetoRelacoes,
  arquitetoResultado,
  arquitetoSequenciaDelta,
  arquitetoTranslate,
  arquitetoXDaPeca,
} from './arquitetoScene'

const copy = ARQUITETO_SCENE_COPY

/** Torre esquerda, torre direita (espelhadas), porta entre elas e a viga em cima das torres. */
function portao(): MoldaSceneDocument {
  const model = makeModel()
  model.parts.push(
    createPart({ id: 'te', name: 'torre esquerda', from: [-6, 0, -2], to: [-2, 8, 2], color: 2 }),
    createPart({ id: 'td', name: 'torre direita', from: [2, 0, -2], to: [6, 8, 2], color: 2 }),
    createPart({ id: 'po', name: 'porta', from: [-2, 0, -1], to: [2, 6, 1], color: 3 }),
    createPart({ id: 'vi', name: 'viga', from: [-6, 8, -2], to: [6, 10, 2], color: 4 }),
  )
  return migrateLegacyModel(model).document
}

const idOf = (doc: MoldaSceneDocument, name: string) =>
  doc.nodes.find((node) => node.name === name)!.id

const mover = (doc: MoldaSceneDocument, name: string, d: [number, number, number]) => {
  const delta = identityMatrix()
  delta[12] = d[0]
  delta[13] = d[1]
  delta[14] = d[2]
  return transformSceneNodes(doc, [idOf(doc, name)], delta)
}

const rel = (
  doc: MoldaSceneDocument,
  tipo: ArquitetoRelacao['tipo'],
  a: string,
  b: string,
): ArquitetoRelacao => ({ id: 'r1', tipo, pecas: [idOf(doc, a), idOf(doc, b)] })

describe('referencial e números', () => {
  test('o zero fica no centro da mesa, com negativos à esquerda e atrás', () => {
    const doc = portao()
    const b = arquitetoBounds(doc, [idOf(doc, 'torre esquerda')])!
    const mundo = arquitetoNumeros(b, 0, 'mundo')!
    expect(mundo.x).toBeLessThan(0)
    expect(mundo.y).toBe(0)
    expect(arquitetoNumero(mundo.x)).toStartWith('−')
    expect(arquitetoNumeros(b, 90, 'peca')).toEqual({ x: 0, y: 0, z: 0, giro: 0 })
    expect(arquitetoNumeros(b, 0, 'vista')).toBeNull()
    expect(arquitetoNumero(3.5)).toBe('3,5')
    expect(arquitetoNumero(-0)).toBe('0')
  })

  test('os eixos da peça giram com ela; os do mundo não', () => {
    expect(arquitetoXDaPeca(0)).toEqual([1, 0])
    expect(arquitetoXDaPeca(90)).toEqual([0, -1])
    expect(arquitetoEixosDirs('mundo', 90, 'perspectiva')[0]).toEqual([1, 0, 0])
    expect(arquitetoEixosDirs('peca', 90, 'perspectiva')[0]).toEqual([0, 0, -1])
    expect(arquitetoEixosDirs('vista', 0, 'lado')[0]).toEqual([0, 0, -1])
  })

  test('mover meio bloco no X da peça girada anda para trás no mundo', () => {
    expect(arquitetoMoverDelta('X', 1, 'mundo', 90)).toEqual([ARQUITETO_STEP, 0, 0])
    expect(arquitetoMoverDelta('X', 1, 'peca', 90)).toEqual([0, 0, -ARQUITETO_STEP])
    expect(arquitetoMoverDelta('Z', -1, 'peca', 0)).toEqual([0, 0, -ARQUITETO_STEP])
  })
})

describe('Prever', () => {
  test('as três opções do canvas e o resultado de cada sequência', () => {
    const [a, b, c] = arquitetoOpcoes(0)
    expect(a).toEqual({ letra: 'A', delta: [ARQUITETO_PREVER_PASSO, 0], gira: true })
    expect(b).toEqual({ letra: 'B', delta: [0, -ARQUITETO_PREVER_PASSO], gira: true })
    expect(c?.gira).toBe(false)
    // Girar e depois mover no X da peça: a peça vai para trás (B).
    expect(arquitetoResultado('girar', 'peca', 0)).toBe('B')
    // No X do mundo, a ordem não importa (A).
    expect(arquitetoResultado('girar', 'mundo', 0)).toBe('A')
    expect(arquitetoResultado('mover', 'mundo', 0)).toBe('A')
    // Movendo primeiro, o X da peça ainda é o do mundo (A).
    expect(arquitetoResultado('mover', 'peca', 0)).toBe('A')
    expect(arquitetoSequenciaDelta('girar', 'peca', 0)).toEqual([0, -ARQUITETO_PREVER_PASSO])
  })

  test('o fantasma troca largura por fundo quando a opção gira', () => {
    const box = { min: [0, 0, 0], max: [4, 2, 2] } as const
    const f = arquitetoFantasma(
      { min: [...box.min], max: [...box.max] },
      { letra: 'A', delta: [4, 0], gira: true },
    )
    expect(f.max[0] - f.min[0]).toBe(2)
    expect(f.max[2] - f.min[2]).toBe(4)
    expect((f.min[0] + f.max[0]) / 2).toBe(6)
  })
})

describe('Prever no documento', () => {
  const redondo = (b: { min: readonly number[]; max: readonly number[] }) =>
    [...b.min, ...b.max].map((v) => Math.round(v * 1e6) / 1e6)

  test('a sequência aplicada para onde a opção do resultado diz, e volta', () => {
    const doc = portao()
    const id = idOf(doc, 'porta')
    for (const [ordem, ref, letra] of [
      ['girar', 'peca', 'B'],
      ['girar', 'mundo', 'A'],
      ['mover', 'peca', 'A'],
    ] as const) {
      const previsao = arquitetoPrevisao(doc, id, { ordem, ref })!
      expect(previsao.resultado).toBe(letra)
      const depois = arquitetoAplicaSequencia(doc, id, { ordem, ref })
      expect(arquitetoGiroGraus(depois, id)).toBe(90)
      expect(redondo(arquitetoBounds(depois, [id])!)).toEqual(redondo(previsao.opcoes[letra]))
      const volta = arquitetoDesfazSequencia(depois, id, previsao.delta)
      expect(arquitetoGiroGraus(volta, id)).toBe(0)
      expect(redondo(arquitetoBounds(volta, [id])!)).toEqual(redondo(previsao.agora))
    }
  })

  test('mover primeiro no X de uma peça já girada para fora das três opções', () => {
    const girada = arquitetoAplicaSequencia(portao(), idOf(portao(), 'porta'), {
      ordem: 'girar',
      ref: 'mundo',
    })
    const id = idOf(girada, 'porta')
    expect(arquitetoPrevisao(girada, id, { ordem: 'mover', ref: 'peca' })?.resultado).toBeNull()
  })

  test('mover pelo delta do mundo, cores das peças e ids novos', () => {
    const doc = portao()
    const id = idOf(doc, 'viga')
    const movida = arquitetoTranslate(doc, [id], [2, 0, 0])
    expect(arquitetoBounds(movida, [id])!.min[0]).toBeCloseTo(-4, 9)
    expect(arquitetoTranslate(doc, [id], [0, 0, 0])).toBe(doc)
    const torre = arquitetoHexDaPeca(doc, idOf(doc, 'torre esquerda'))
    expect(torre).toMatch(/^#[0-9a-f]{6}$/)
    // As duas torres nasceram com a mesma cor: trocar a cor com nome muda as duas.
    const daCor = arquitetoPecasDaCor(doc, torre!)
    expect(daCor).toContain(idOf(doc, 'torre esquerda'))
    expect(daCor).toContain(idOf(doc, 'torre direita'))
    expect(daCor).not.toContain(idOf(doc, 'porta'))
    expect(arquitetoNovoId('r', [{ id: 'r1' }, { id: 'r3' }])).toBe('r4')
    expect(arquitetoNovoId('r', [{ id: 'r2' }])).toBe('r3')
  })
})

describe('relações', () => {
  test('o portão de pé: tudo vale', () => {
    const doc = portao()
    const all = arquitetoRelacoes(doc, [
      rel(doc, 'encostadas', 'torre esquerda', 'porta'),
      rel(doc, 'espelhadas', 'torre esquerda', 'torre direita'),
      rel(doc, 'mesmaAltura', 'torre esquerda', 'porta'),
      rel(doc, 'apoiada', 'viga', 'torre direita'),
      rel(doc, 'alinhadas', 'porta', 'viga'),
    ])
    expect(all.every((entry) => entry.ok)).toBe(true)
  })

  test('quebrada sobe para o topo e o conserto devolve a relação', () => {
    const base = portao()
    const doc = mover(base, 'torre direita', [0, 2, 0])
    const relacoes = [
      rel(doc, 'encostadas', 'torre esquerda', 'porta'),
      rel(doc, 'mesmaAltura', 'torre esquerda', 'torre direita'),
    ]
    const [primeira, segunda] = arquitetoRelacoes(doc, relacoes)
    expect(primeira?.ok).toBe(false)
    expect(primeira?.relacao.tipo).toBe('mesmaAltura')
    expect(segunda?.ok).toBe(true)
    const conserto = primeira!.conserto!
    expect(conserto.id).toBe(idOf(doc, 'torre direita'))
    expect(conserto.delta).toEqual([0, -2, 0])
    const consertado = mover(doc, 'torre direita', conserto.delta as [number, number, number])
    expect(arquitetoAvaliaRelacao(consertado, relacoes[1]!).ok).toBe(true)
  })

  test('encostadas com vão, espelhadas tortas e a peça que sumiu', () => {
    const doc = mover(portao(), 'porta', [2, 0, 0])
    const enc = arquitetoAvaliaRelacao(doc, rel(doc, 'encostadas', 'torre esquerda', 'porta'))
    expect(enc.ok).toBe(false)
    expect(enc.conserto?.delta).toEqual([-2, 0, 0])
    const torta = mover(portao(), 'torre direita', [0, 0, 2])
    const esp = arquitetoAvaliaRelacao(
      torta,
      rel(torta, 'espelhadas', 'torre esquerda', 'torre direita'),
    )
    expect(esp.ok).toBe(false)
    expect(esp.conserto?.delta).toEqual([0, 0, -2])
    const sumiu = arquitetoAvaliaRelacao(doc, { id: 'r9', tipo: 'apoiada', pecas: ['x', 'y'] })
    expect(sumiu).toMatchObject({ ok: false, existe: false, conserto: null })
  })

  test('apoiada: a de cima flutuando desce no conserto', () => {
    const doc = mover(portao(), 'viga', [0, 2, 0])
    const r = arquitetoAvaliaRelacao(doc, rel(doc, 'apoiada', 'viga', 'torre esquerda'))
    expect(r.ok).toBe(false)
    expect(r.conserto).toEqual({ id: idOf(doc, 'viga'), delta: [0, -2, 0] })
  })
})

describe('o que a vista não mostra', () => {
  test('de frente a porta fica atrás da... nada; de cima as alturas somem', () => {
    const doc = portao()
    expect(arquitetoNaoMostra(doc, 'perspectiva')[0]).toBe(copy.vistas.perspectiva[0])
    const cima = arquitetoNaoMostra(doc, 'cima')
    expect(cima[0]).toBe(copy.vistas.cima[0])
    expect(cima.length).toBe(2)
  })

  test('de lado a torre da frente esconde a de trás', () => {
    // De lado (+x olha para −x): a torre direita (x maior) cobre a esquerda.
    const doc = portao()
    const lado = arquitetoNaoMostra(doc, 'lado')
    expect(lado).toContain(copy.vistas.escondida('torre esquerda'))
  })
})
