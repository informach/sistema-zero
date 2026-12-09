import { describe, expect, test } from 'bun:test'
import { PedagogicalClassificationSchema } from '../src/learning-difficulty'
import {
  MISSAO_SABER_PEDAGOGICAL_REVIEW,
  missaoSaberPedagogicalClassification,
} from '../src/missao-saber/pedagogical-review'

describe('primeiro lote editorial de dificuldade do Missão Saber', () => {
  test('limita a proposta às quatro identidades examinadas do mesmo tema e faixa', () => {
    expect(
      MISSAO_SABER_PEDAGOGICAL_REVIEW.map(({ sourceNamespace, key, classification }) => ({
        sourceNamespace,
        key,
        band: classification.ageBand,
        topic: classification.topic,
        difficulty: classification.difficulty,
        status: classification.status,
      })),
    ).toEqual([
      {
        sourceNamespace: 'informach.missao-saber',
        key: 'missao-saber-explorador-bloco-repete',
        band: 'explorador',
        topic: 'Padrões de repetição',
        difficulty: { from: 'basic', to: 'basic' },
        status: 'proposed',
      },
      {
        sourceNamespace: 'informach.missao-saber.acervo',
        key: 'sequencias-iniciais-1',
        band: 'explorador',
        topic: 'Padrões de repetição',
        difficulty: { from: 'intermediate', to: 'intermediate' },
        status: 'proposed',
      },
      {
        sourceNamespace: 'informach.missao-saber.laboratorios',
        key: 'laboratorio.l09.padrao-repetido',
        band: 'explorador',
        topic: 'Padrões de repetição',
        difficulty: { from: 'intermediate', to: 'intermediate' },
        status: 'proposed',
      },
      {
        sourceNamespace: 'informach.missao-saber.acervo',
        key: 'investigacao.sequencias-iniciais',
        band: 'explorador',
        topic: 'Padrões de repetição',
        difficulty: { from: 'advanced', to: 'advanced' },
        status: 'proposed',
      },
    ])
    for (const { classification } of MISSAO_SABER_PEDAGOGICAL_REVIEW) {
      expect(PedagogicalClassificationSchema.safeParse(classification).success).toBe(true)
      expect(classification.prerequisites.length > 0).toBe(true)
      expect(classification.supports.length > 0).toBe(true)
    }
  })

  test('não infere dificuldade de outra origem, tema, faixa ou avaliação reservada', () => {
    const unreviewed = [
      ['informach.missao-saber.acervo', 'missao-saber-explorador-bloco-repete'],
      ['informach.missao-saber', 'missao-saber-explorador-de-as-instrucoes'],
      ['informach.missao-saber', 'missao-saber-construtor-figuras-crescem'],
      ['informach.missao-saber.acervo', 'sequencias-iniciais-2'],
      ['informach.missao-saber.acervo', 'bank.diagnostic.mirim-1'],
      ['informach.missao-saber.acervo', 'bank.exam.mirim-1'],
      ['informach.missao-saber.laboratorios', 'laboratorio.l09.figuras-crescentes'],
    ] as const
    for (const [sourceNamespace, key] of unreviewed) {
      expect(missaoSaberPedagogicalClassification(sourceNamespace, key)).toBeUndefined()
    }
  })

  test('uma edição de autoria não altera a proposta das próximas gerações', () => {
    const sourceNamespace = 'informach.missao-saber'
    const key = 'missao-saber-explorador-bloco-repete'
    const result = missaoSaberPedagogicalClassification(sourceNamespace, key)
    if (!result) throw new Error('Proposta do lote ausente.')
    Object.assign(result, { status: 'reviewed', supports: [] })
    Object.assign(result.difficulty, { from: 'advanced' })
    const fresh = missaoSaberPedagogicalClassification(sourceNamespace, key)
    expect(fresh?.status).toBe('proposed')
    expect(fresh?.difficulty.from).toBe('basic')
    expect((fresh?.supports.length ?? 0) > 0).toBe(true)
  })
})
