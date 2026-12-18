/** As contas puras do Molda do Visionário (18/12/2026): metros, escala, crescer, vistas e cotas. */
import { describe, expect, test } from 'bun:test'
import { transformSceneNodes } from '../../../../scene/commands'
import { createSceneProject } from '../../../../scene/createProject'
import type { MoldaSceneDocument } from '../../../../scene/document'
import { identityMatrix } from '../../../../scene/matrix'
import { sceneLocalBounds, setSceneAuthoringPivot } from '../../../../scene/pivot'
import { addScenePrimitiveStacked } from '../../../../scene/placement'
import { arquitetoBounds } from './arquitetoScene'
import {
  visionarioCartaoAtual,
  visionarioComProposta,
  visionarioCotaLinha,
  visionarioCotas,
  visionarioCrescer,
  visionarioCusto,
  visionarioEscalaDe,
  visionarioFolga,
  visionarioGuardiaMetros,
  visionarioIdDaParte,
  visionarioMedidas,
  visionarioMetas,
  visionarioMetros,
  visionarioNumerosEmMetros,
  visionarioPivoMundo,
  visionarioPontoEmMetros,
  visionarioPropostaNaTela,
  visionarioRaizes,
  visionarioSemCriterio,
  visionarioUnidadesEmMetros,
} from './visionarioScene'

/** Torre esquerda, porta e torre direita lado a lado (x de −3 a 3), um bloco cada. */
function portao(): MoldaSceneDocument {
  let doc = createSceneProject({ kind: 'empty', name: 'Portão da torre' })
  for (const name of ['torre esquerda', 'porta', 'torre direita'])
    doc = addScenePrimitiveStacked(doc, 'box', name, [])
  for (const [name, x] of [
    ['torre esquerda', -3],
    ['porta', -1],
    ['torre direita', 1],
  ] as const) {
    const id = doc.nodes.find((node) => node.name === name)!.id
    const b = arquitetoBounds(doc, [id])!
    const delta = identityMatrix()
    delta[12] = x - b.min[0]
    delta[13] = -b.min[1]
    delta[14] = -1 - b.min[2]
    doc = transformSceneNodes(doc, [id], delta)
  }
  return doc
}
const idOf = (doc: MoldaSceneDocument, name: string) =>
  doc.nodes.find((node) => node.name === name)!.id

describe('metros pela escala do projeto', () => {
  test('a escrita: duas casas, vírgula, o menos de verdade e o zero sem sinal', () => {
    expect(visionarioMetros(1.6)).toBe('1,60 m')
    expect(visionarioMetros(-0.4)).toBe('−0,40 m')
    expect(visionarioMetros(-0.001)).toBe('0,00 m')
    expect(visionarioMetros(12, 'm²')).toBe('12,00 m²')
  })

  test('a escala de partida é 1 m por bloco; a Guardiã de 2 blocos muda com ela', () => {
    expect(visionarioEscalaDe(undefined)).toBe(1)
    expect(visionarioEscalaDe({ escala: 0.8 })).toBe(0.8)
    expect([0.5, 0.8, 1].map((e) => visionarioGuardiaMetros(e as 0.5 | 0.8 | 1))).toEqual([
      1, 1.6, 2,
    ])
    // 2 unidades do palco = 1 bloco.
    expect(visionarioUnidadesEmMetros(4, 0.8)).toBeCloseTo(1.6)
  })

  test('os números do Arquiteto (em blocos) viram metros; o giro segue em graus', () => {
    expect(visionarioNumerosEmMetros({ x: -1, y: 0, z: 0.5, giro: 90 }, 0.8)).toEqual([
      '−0,80 m',
      '0,00 m',
      '0,40 m',
      '90°',
    ])
    expect(visionarioNumerosEmMetros(null, 1)).toBeNull()
    expect(visionarioPontoEmMetros([2, 1, -2], 0.5)).toEqual(['0,50 m', '0,25 m', '−0,50 m'])
  })
})

describe('medidas pelo uso e escalar', () => {
  test('a escolhida, o modelo e a Guardiã, em metros', () => {
    const doc = portao()
    const m = visionarioMedidas(doc, idOf(doc, 'porta'), 0.8)
    expect(m.guardia).toBeCloseTo(1.6)
    expect(m.escolhida?.altura).toBeCloseTo(0.8)
    expect(m.escolhida?.largura).toBeCloseTo(0.8)
    expect(m.modelo?.largura).toBeCloseTo(2.4)
    expect(visionarioMedidas(doc, null, 1).escolhida).toBeNull()
  })

  test('a Guardiã passa com folga, raspando ou não passa', () => {
    expect(visionarioFolga(2.4, 1)).toEqual({ tipo: 'folga', metros: expect.closeTo(0.4) })
    expect(visionarioFolga(1.6, 0.8)).toEqual({ tipo: 'raspando', metros: 0 })
    expect(visionarioFolga(1, 1)).toEqual({ tipo: 'naoPassa', metros: 1 })
  })

  test('crescer ×2: comprimento ×2, área da frente ×4, volume ×8', () => {
    const doc = portao()
    const um = visionarioCrescer(doc, 1, 1)!
    expect(um.comprimento).toBeCloseTo(3)
    expect(um.area).toBeCloseTo(3)
    expect(um.volume).toBeCloseTo(3)
    const dois = visionarioCrescer(doc, 1, 2)!
    expect(dois.vezes).toEqual({ comprimento: 2, area: 4, volume: 8 })
    expect(dois.comprimento).toBeCloseTo(6)
    expect(dois.area).toBeCloseTo(12)
    expect(dois.volume).toBeCloseTo(24)
    expect(visionarioCrescer(createSceneProject({ kind: 'empty', name: 'x' }), 1, 2)).toBeNull()
  })

  test('as raízes do modelo são o que escalar o modelo inteiro move', () => {
    const doc = portao()
    expect(visionarioRaizes(doc).sort()).toEqual(
      ['torre esquerda', 'porta', 'torre direita'].map((n) => idOf(doc, n)).sort(),
    )
  })
})

describe('pivô, cotas e custo', () => {
  test('o pivô no mundo segue o ponto de giro da peça', () => {
    let doc = portao()
    const id = idOf(doc, 'porta')
    const local = sceneLocalBounds(doc, id)!
    doc = setSceneAuthoringPivot(doc, id, [local.min[0], local.min[1], local.center[2]])
    const p = visionarioPivoMundo(doc, id)!
    // A dobradiça da porta: o canto esquerdo da base (x = −1), no meio do fundo.
    expect(p[0]).toBeCloseTo(-1)
    expect(p[1]).toBeCloseTo(0)
    expect(p[2]).toBeCloseTo(0)
    expect(visionarioPivoMundo(doc, 'sumiu')).toBeNull()
  })

  test('cada cota é uma linha fora da peça com o rótulo em metros', () => {
    const doc = portao()
    const peca = idOf(doc, 'porta')
    const altura = visionarioCotaLinha(doc, { id: 'k1', peca, eixo: 'y' }, 0.8)!
    expect(altura.from[1]).toBeCloseTo(0)
    expect(altura.to[1]).toBeCloseTo(2)
    expect(altura.from[0]).toBeGreaterThan(1)
    expect(altura.rotulo).toBe('0,80 m')
    const largura = visionarioCotaLinha(doc, { id: 'k2', peca, eixo: 'x' }, 1)!
    expect([largura.from[0], largura.to[0]]).toEqual([-1, 1])
    expect(largura.from[2]).toBeGreaterThan(1)
    expect(largura.rotulo).toBe('1,00 m')
    // A cota de uma peça que saiu some da tela (o documento guarda até ela ser tirada).
    expect(
      visionarioCotas(
        doc,
        [
          { id: 'k1', peca, eixo: 'z' },
          { id: 'k2', peca: 'sumiu', eixo: 'x' },
        ],
        1,
      ).map((c) => c.cota.id),
    ).toEqual(['k1'])
  })

  test('o custo conta triângulos e peças; a meta vem do texto da Proposta', () => {
    expect(visionarioCusto(portao())).toEqual({ triangulos: 36, pecas: 3 })
    expect(visionarioMetas(['Até 600 triângulos', 'o .glb até 200 KB'])).toEqual({
      triangulos: 600,
      kb: 200,
    })
    expect(visionarioMetas(['no máximo 1.200 triangulos']).triangulos).toBe(1200)
    expect(visionarioMetas(['A Guardiã passa pela porta'])).toEqual({ triangulos: null, kb: null })
  })
})

describe('vistas e a Proposta da parte', () => {
  test('a perspectiva vira a projeção escolhida; as 4 vistas não têm cartão', () => {
    expect(visionarioCartaoAtual('perspectiva', 'iso')).toBe('iso')
    expect(visionarioCartaoAtual('perspectiva', 'conica')).toBe('conica')
    expect(visionarioCartaoAtual('frente', 'conica')).toBe('frente')
    expect(visionarioCartaoAtual('quatro', 'iso')).toBeNull()
  })

  test('na aula a Proposta da parte vem primeiro e fica; os critérios da pessoa continuam', () => {
    const parte = {
      objetivo: 'O portão da torre',
      publico: 'a turma do 7º ano',
      criterios: ['A Guardiã passa pela porta'],
      pedirTeste: true,
    }
    const guardada = {
      objetivo: 'outro',
      publico: '',
      criterios: [
        { id: visionarioIdDaParte(0), nome: 'velho', origem: 'parte' as const },
        { id: 'c1', nome: 'Acha a entrada', origem: 'meu' as const },
      ],
      primeira: [],
      fora: [],
    }
    const tela = visionarioPropostaNaTela(guardada, parte)
    expect(tela.objetivo).toBe('O portão da torre')
    expect(tela.publico).toBe('a turma do 7º ano')
    expect(tela.criterios).toEqual([
      { id: 'parte-0', nome: 'A Guardiã passa pela porta', origem: 'parte' },
      { id: 'c1', nome: 'Acha a entrada', origem: 'meu' },
    ])
    // Fora da aula vale a do documento.
    expect(visionarioPropostaNaTela(guardada, undefined)).toBe(guardada)
    expect(visionarioPropostaNaTela(undefined, undefined).criterios).toEqual([])
  })
})

describe('um critério só nas duas listas (Proposta e Arquiteto)', () => {
  const vazia = { objetivo: '', publico: '', criterios: [], primeira: [], fora: [] }

  test('gravar a Proposta cria o critério do Arquiteto com o MESMO id, como hipótese', () => {
    const proposta = {
      ...vazia,
      criterios: [{ id: 'k1', nome: 'Acha a entrada', origem: 'meu' as const }],
    }
    const doc = visionarioComProposta(portao(), proposta)
    expect(doc.visionario?.proposta?.criterios).toEqual(proposta.criterios)
    expect(doc.arquiteto?.criterios).toEqual([
      {
        id: 'k1',
        nome: 'Acha a entrada',
        contexto: null,
        estado: 'hipotese',
        evidencia: '',
        impressao: null,
      },
    ])
    // Gravar de novo não duplica nem mexe no estado do critério do Arquiteto.
    expect(visionarioComProposta(doc, proposta)).toBe(doc)
  })

  test('o critério das Decisões entra na Proposta; tirar o da pessoa sai das duas', () => {
    let doc = visionarioComProposta(portao(), {
      ...vazia,
      criterios: [{ id: 'k1', nome: 'Acha a entrada', origem: 'meu' }],
    })
    const outro = { ...doc.arquiteto!.criterios![0]!, id: 'k2', nome: 'Lê de longe' }
    doc = {
      ...doc,
      arquiteto: { ...doc.arquiteto, criterios: [...doc.arquiteto!.criterios!, outro] },
    }
    const tela = visionarioPropostaNaTela(
      doc.visionario?.proposta,
      undefined,
      doc.arquiteto?.criterios,
    )
    expect(tela.criterios.map((c) => [c.id, c.origem])).toEqual([
      ['k1', 'meu'],
      ['k2', 'meu'],
    ])
    doc = visionarioSemCriterio(doc, tela, 'k1')
    expect(doc.visionario?.proposta?.criterios.map((c) => c.id)).toEqual(['k2'])
    expect(doc.arquiteto?.criterios?.map((c) => c.id)).toEqual(['k2'])
    // Os da parte da aula não saem.
    const comParte = visionarioPropostaNaTela(undefined, {
      objetivo: 'o',
      publico: 'p',
      criterios: ['Da aula'],
      pedirTeste: false,
    })
    expect(visionarioSemCriterio(doc, comParte, 'parte-0')).toBe(doc)
  })
})
