/** As contas puras do Molda do Arquiteto (17/12/2026): referencial, Prever, relações e vistas. */
import { describe, expect, test } from 'bun:test'
import type { ArquitetoRelacao } from '@sistemazero/core/creations/arquiteto-work'
import { ARQUITETO_SCENE_COPY } from '../../../../core/faiscaSceneCopy'
import { createPart } from '../../../../core/model'
import { transformSceneNodes } from '../../../../scene/commands'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { migrateLegacyModel } from '../../../../scene/migrateLegacy'
import { setSceneAuthoringPivot } from '../../../../scene/pivot'
import { makeModel } from '../../../../testing/fixtures'
import {
  ARQUITETO_PREVER_PASSO,
  ARQUITETO_STEP,
  arquitetoAplicaSequencia,
  arquitetoAvaliaRelacao,
  arquitetoBounds,
  arquitetoClipeDasPoses,
  arquitetoComPoses,
  arquitetoCriterioDaEscolha,
  arquitetoDesfazSequencia,
  arquitetoEixosDirs,
  arquitetoEscala,
  arquitetoEstadoDoCriterio,
  arquitetoFantasma,
  arquitetoGiroGraus,
  arquitetoHexDaPeca,
  arquitetoMexerFace,
  arquitetoMoverDelta,
  arquitetoNaoMostra,
  arquitetoNomeDasPoses,
  arquitetoNovoId,
  arquitetoNumero,
  arquitetoNumeros,
  arquitetoOpcoes,
  arquitetoPecasDaCor,
  arquitetoPivoMovido,
  arquitetoPivoNumeros,
  arquitetoPlacar,
  arquitetoPoses,
  arquitetoPrevisao,
  arquitetoProporcao,
  arquitetoPuxar,
  arquitetoRelacoes,
  arquitetoResultado,
  arquitetoSemPoses,
  arquitetoSequenciaDelta,
  arquitetoTempoDaPose,
  arquitetoTranslate,
  arquitetoVistaAberta,
  arquitetoVistaDoCriterio,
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

// ----- Rodada 2 (18/12/2026) -----

describe('poses (2 a 4) como um clipe do documento', () => {
  const poses = [
    { nome: 'Fechada', giro: 0, altura: 0 },
    { nome: 'Aberta', giro: 90, altura: 0.5 },
  ]
  let n = 0
  const ids = () => `clip${++n}`

  test('grava, lê de volta e troca no lugar (o mesmo id)', () => {
    const doc = portao()
    const porta = idOf(doc, 'porta')
    const com = arquitetoComPoses(doc, porta, poses, 2, ids)
    const lido = arquitetoPoses(com, porta)
    expect(lido?.poses).toEqual(poses)
    expect(lido?.segundos).toBe(2)
    const clip = arquitetoClipeDasPoses(com, porta)!
    expect(clip.name).toBe('Poses: Fechada | Aberta')
    expect(clip.loop).toBe(true)
    // Pose 1, pose 2 e a pose 1 de novo no fim (uma volta).
    expect(clip.tracks.map((t) => t.keys.map((k) => k.time))).toEqual([
      [0, 1, 2],
      [0, 1, 2],
    ])
    const tres = arquitetoComPoses(
      com,
      porta,
      [...poses, { nome: 'Meio', giro: 45, altura: 0 }],
      3,
      ids,
    )
    expect(tres.animations?.length).toBe(1)
    expect(arquitetoClipeDasPoses(tres, porta)?.id).toBe(clip.id)
    expect(arquitetoPoses(tres, porta)?.poses.map((p) => p.giro)).toEqual([0, 90, 45])
    expect(arquitetoTempoDaPose(2, 3, 3)).toBe(2)
    // O mesmo conteúdo = o mesmo documento (nenhum passo de desfazer).
    expect(arquitetoComPoses(tres, porta, arquitetoPoses(tres, porta)!.poses, 3, ids)).toBe(tres)
    expect(arquitetoSemPoses(tres, porta).animations ?? []).toEqual([])
  })

  test('recusa menos de 2 e mais de 4 poses; o nome cabe em 48 letras', () => {
    const doc = portao()
    const porta = idOf(doc, 'porta')
    expect(() => arquitetoComPoses(doc, porta, [poses[0]!], 2, ids)).toThrow(copy.poses.say.quantas)
    const longas = Array.from({ length: 4 }, (_, i) => ({
      nome: `Uma pose com nome comprido ${i}`,
      giro: 0,
      altura: 0,
    }))
    const nome = arquitetoNomeDasPoses(longas.map((p) => p.nome))
    expect(nome.length).toBeLessThanOrEqual(48)
    expect(nome.split(' | ').length).toBe(4)
    expect(() => arquitetoComPoses(doc, porta, [...longas, poses[0]!], 2, ids)).toThrow()
  })
})

describe('ferramentas novas: pivô, puxar e malha', () => {
  test('o pivô anda meio bloco nos eixos da peça e não sai da peça', () => {
    const doc = portao()
    const porta = idOf(doc, 'porta')
    const numeros = arquitetoPivoNumeros(doc, porta)!
    expect(numeros.length).toBe(3)
    const ponto = arquitetoPivoMovido(doc, porta, 0, -1)!
    const node = doc.nodes.find((entry) => entry.id === porta)!
    const antes = node.kind === 'mesh' && node.pivot ? node.pivot[0] : 0
    expect(ponto[0]).toBeCloseTo(antes - ARQUITETO_STEP, 6)
    const movido = setSceneAuthoringPivot(doc, porta, ponto)
    expect(arquitetoPivoNumeros(movido, porta)![0]).toBeCloseTo(numeros[0] - 0.5, 6)
    // Andando sempre para −X, uma hora passa de meio bloco fora da peça (2 blocos de largura).
    let atual = doc
    let passos = 0
    for (;;) {
      const p = arquitetoPivoMovido(atual, porta, 0, -1)
      if (!p) break
      atual = setSceneAuthoringPivot(atual, porta, p)
      passos++
      expect(passos).toBeLessThan(10)
    }
    expect(passos).toBeGreaterThan(0)
  })

  test('Puxar em cima: a forma pronta vira malha e cresce meio bloco', () => {
    const doc = portao()
    const porta = idOf(doc, 'porta')
    const antes = arquitetoBounds(doc, [porta])!
    const puxado = arquitetoPuxar(doc, porta, 'cima')
    const depois = arquitetoBounds(puxado, [porta])!
    expect(depois.max[1]).toBeCloseTo(antes.max[1] + ARQUITETO_STEP, 6)
    expect(depois.min[1]).toBeCloseTo(antes.min[1], 6)
    const node = puxado.nodes.find((entry) => entry.id === porta)!
    const geometry = puxado.geometries.find((g) => node.kind === 'mesh' && g.id === node.geometryId)
    expect(geometry?.kind).toBe('mesh')
  })

  test('Malha: a face de cima anda meio bloco em X (o telhado torto)', () => {
    const doc = portao()
    const viga = idOf(doc, 'viga')
    const antes = arquitetoBounds(doc, [viga])!
    const torto = arquitetoMexerFace(doc, viga, 'cima', 0, 1)
    const depois = arquitetoBounds(torto, [viga])!
    expect(depois.max[0]).toBeCloseTo(antes.max[0] + ARQUITETO_STEP, 6)
    expect(depois.min[0]).toBeCloseTo(antes.min[0], 6)
    expect(depois.max[1]).toBeCloseTo(antes.max[1], 6)
  })
})

describe('escala pela finalidade (a Guardiã de 2 blocos)', () => {
  const caixa = (altura: number, largura: number) => ({
    min: [0, 0, 0] as [number, number, number],
    max: [largura * 2, altura * 2, 1] as [number, number, number],
  })
  test('porta: folga, raspando, não passa e estreita', () => {
    const e = copy.escala
    expect(arquitetoEscala(caixa(3, 2), 'porta')).toMatchObject({
      altura: 3,
      largura: 2,
      proporcao: '3 : 2',
      ok: true,
      frase: e.porta.folga('1'),
    })
    expect(arquitetoEscala(caixa(2, 2), 'porta')).toMatchObject({
      ok: false,
      frase: e.porta.raspando,
    })
    expect(arquitetoEscala(caixa(1.5, 2), 'porta').frase).toBe(e.porta.naoPassa('0,5'))
    expect(arquitetoEscala(caixa(3, 0.5), 'porta').frase).toBe(e.porta.estreita)
  })
  test('mesa, banco e personagem', () => {
    const e = copy.escala
    expect(arquitetoEscala(caixa(1, 2), 'mesa').frase).toBe(e.mesa.boa)
    expect(arquitetoEscala(caixa(2, 2), 'mesa').ok).toBe(false)
    expect(arquitetoEscala(caixa(0.5, 1), 'banco').frase).toBe(e.banco.bom)
    expect(arquitetoEscala(caixa(4, 1), 'personagem').frase).toBe(e.personagem.maior('2'))
    expect(arquitetoProporcao(1.5, 1)).toBe('3 : 2')
  })
})

describe('critérios por vista e alternativas', () => {
  const criterio = (estado: 'hipotese' | 'conferido' | 'naoPassou', impressao: string | null) => ({
    id: 'k1',
    nome: 'A Guardiã passa',
    contexto: 'frente' as const,
    estado,
    evidencia: '',
    impressao,
  })
  test('Hipótese, Conferido, Mudou depois e Não passou', () => {
    expect(arquitetoEstadoDoCriterio(criterio('hipotese', null), 'v1:a')).toBe('hipotese')
    expect(arquitetoEstadoDoCriterio(criterio('conferido', 'v1:a'), 'v1:a')).toBe('conferido')
    expect(arquitetoEstadoDoCriterio(criterio('conferido', 'v1:a'), 'v1:b')).toBe('mudou')
    expect(arquitetoEstadoDoCriterio(criterio('naoPassou', 'v1:a'), 'v1:b')).toBe('naoPassou')
    expect(arquitetoVistaDoCriterio(criterio('hipotese', null))).toBe('frente')
    expect(
      arquitetoVistaDoCriterio({ ...criterio('hipotese', null), contexto: 'noite' as const }),
    ).toBe(null)
  })
  test('a vista aberta pelo palco (as 4 vistas não valem como uma)', () => {
    expect(arquitetoVistaAberta('front', false)).toBe('frente')
    expect(arquitetoVistaAberta('right', false)).toBe('lado')
    expect(arquitetoVistaAberta('top', false)).toBe('cima')
    expect(arquitetoVistaAberta('mesa', false)).toBe('perspectiva')
    expect(arquitetoVistaAberta('mesa', true)).toBe(null)
  })
  test('placar e o critério que pesou', () => {
    const work = {
      criterios: [criterio('hipotese', null), { ...criterio('hipotese', null), id: 'k2' }],
      comparacao: { a: 'v', b: 'agora', notas: { k1: 'B', k2: 'E' } as const, escolhida: null },
    }
    expect(arquitetoPlacar(work)).toEqual({ a: 0, b: 1, e: 1, faltam: 0, vencedora: 'B' })
    expect(arquitetoCriterioDaEscolha(work, 'B')).toBe('k1')
    expect(arquitetoCriterioDaEscolha(work, 'A')).toBe('')
  })
})
