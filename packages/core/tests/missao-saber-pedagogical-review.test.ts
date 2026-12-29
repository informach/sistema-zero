import { describe, expect, test } from 'bun:test'
import { formatMissaoSaberJson } from '../../../scripts/missao-saber/files'
import { pedagogicalReviewContentHash } from '../../../scripts/missao-saber/review-content'
import { createMissaoSaberManifestEntries } from '../src/activity-manifests/pilot'
import { findBnccSkill } from '../src/bncc'
import { PedagogicalClassificationSchema } from '../src/learning-difficulty'
import {
  MISSAO_SABER_PEDAGOGICAL_REVIEW,
  missaoSaberCurricularReferences,
  missaoSaberPedagogicalClassification,
  missaoSaberPedagogicalClassifications,
  missaoSaberPedagogicalReview,
} from '../src/missao-saber/pedagogical-review'

function pilotContent() {
  const entry = createMissaoSaberManifestEntries().find(
    (value) => value.key === 'missao-saber-explorador-explicar-caminho',
  )
  if (!entry) throw new Error('Atividade do piloto ausente.')
  return entry.content
}

describe('revisão editorial completa de dificuldade e BNCC do Missão Saber', () => {
  test('cobre as 896 identidades com dificuldade revisada, evidência e conteúdo fixado', () => {
    expect(MISSAO_SABER_PEDAGOGICAL_REVIEW).toHaveLength(896)
    expect(
      new Set(
        MISSAO_SABER_PEDAGOGICAL_REVIEW.map((entry) => `${entry.sourceNamespace}:${entry.key}`),
      ).size,
    ).toBe(896)
    for (const review of MISSAO_SABER_PEDAGOGICAL_REVIEW) {
      expect(review.classifications.length).toBeGreaterThan(0)
      expect(review.reviewedContentSha256).toMatch(/^[a-f0-9]{64}$/)
      expect(review.bnccNote.length).toBeGreaterThanOrEqual(10)
      for (const classification of review.classifications) {
        expect(PedagogicalClassificationSchema.safeParse(classification).success).toBe(true)
        expect(classification.status).toBe('reviewed')
        expect(classification.prerequisites.length).toBeGreaterThan(0)
        expect(classification.supports.length).toBeGreaterThan(0)
      }
      for (const link of review.bncc) {
        expect(findBnccSkill(link.code)).not.toBeNull()
        expect(link.evidence.length).toBeGreaterThanOrEqual(10)
        expect(link.stepKeys.length).toBeGreaterThan(0)
      }
    }
  })

  test('os 28 bancos têm revisão individual de suas 336 questões e vínculos por etapa', () => {
    const banks = MISSAO_SABER_PEDAGOGICAL_REVIEW.filter((entry) => entry.questionReviews)
    expect(banks).toHaveLength(28)
    expect(banks.reduce((total, entry) => total + (entry.questionReviews?.length ?? 0), 0)).toBe(
      336,
    )
    for (const bank of banks) {
      const questions = bank.questionReviews ?? []
      expect(questions).toHaveLength(12)
      expect(new Set(questions.map((question) => question.stepKey)).size).toBe(12)
      for (const question of questions) {
        expect(question.topic.length).toBeGreaterThan(0)
        expect(question.rationale.length).toBeGreaterThanOrEqual(10)
        expect(['basic', 'intermediate', 'advanced']).toContain(question.difficulty)
        expect([...question.bnccCodes].sort()).toEqual(
          bank.bncc
            .filter((link) => link.stepKeys.includes(question.stepKey))
            .map((link) => link.code)
            .sort(),
        )
      }
    }
  })

  test('identidade desconhecida não herda revisão, dificuldade ou BNCC de outro recurso', () => {
    const unknown = [
      ['informach.missao-saber.acervo', 'missao-saber-explorador-bloco-repete'],
      ['outra-fonte.educacional', 'sequencias-iniciais-1'],
      ['informach.missao-saber.acervo', 'atividade-ainda-nao-revisada'],
      ['informach.missao-saber.laboratorios', 'laboratorio.l09.modo-inexistente'],
    ] as const
    for (const [sourceNamespace, key] of unknown) {
      expect(missaoSaberPedagogicalReview(sourceNamespace, key)).toBeUndefined()
      expect(missaoSaberPedagogicalClassification(sourceNamespace, key)).toBeUndefined()
      expect(missaoSaberPedagogicalClassifications(sourceNamespace, key)).toEqual([])
      expect(missaoSaberCurricularReferences(sourceNamespace, key)).toEqual([])
    }
  })

  test('editar uma cópia não altera dificuldade, evidências ou notas das próximas consultas', () => {
    const sourceNamespace = 'informach.missao-saber'
    const key = 'missao-saber-explorador-bloco-repete'
    const result = missaoSaberPedagogicalReview(sourceNamespace, key)
    if (!result) throw new Error('Revisão editorial ausente.')
    const original = structuredClone(result)
    const classification = result.classifications[0]
    const link = result.bncc[0]
    if (!classification || !link) throw new Error('Revisão incompleta.')
    Object.assign(classification, { status: 'proposed', supports: [] })
    Object.assign(classification.difficulty, { from: 'advanced' })
    Object.assign(link, { evidence: 'Evidência alterada na autoria.', stepKeys: ['outra-etapa'] })
    Object.assign(result, { bnccNote: 'Nota alterada na autoria.', contentNotes: [] })
    expect(missaoSaberPedagogicalReview(sourceNamespace, key)).toEqual(original)

    const single = missaoSaberPedagogicalClassification(sourceNamespace, key)
    const many = missaoSaberPedagogicalClassifications(sourceNamespace, key)
    if (!single || !many[0]) throw new Error('Classificação ausente.')
    Object.assign(single.difficulty, { from: 'advanced' })
    Object.assign(many[0], { supports: [] })
    expect(missaoSaberPedagogicalClassifications(sourceNamespace, key)).toEqual(
      original.classifications,
    )
  })

  test('conserva somente os códigos sustentados pelas ações do padrão, dos passos e do Soma', () => {
    const cases = [
      ['informach.missao-saber', 'missao-saber-explorador-bloco-repete', ['EF02MA11']],
      ['informach.missao-saber', 'missao-saber-inventor-passos-independentes', ['EF01CO03']],
      ['informach.missao-saber.pecas', 'pecas.soma', ['EF02MA14']],
    ] as const
    for (const [sourceNamespace, key, codes] of cases) {
      const review = missaoSaberPedagogicalReview(sourceNamespace, key)
      expect(review?.bncc.map((link) => link.code)).toEqual([...codes])
      const references = missaoSaberCurricularReferences(sourceNamespace, key)
      expect(references.map((reference) => reference.code)).toEqual([...codes])
      for (const reference of references) {
        expect(reference.framework).toBe('BNCC')
        expect(reference.sourceDocument).toMatch(/^https:\/\//)
        expect(Object.hasOwn(reference, 'evidence')).toBe(false)
        expect(Object.hasOwn(reference, 'stepKeys')).toBe(false)
      }
    }
  })

  test('cubo de duas camadas e pentominós 6 por 10 têm dificuldade intermediária', () => {
    for (const key of ['pecas.cubo-2', 'pecas.pentominos-6x10']) {
      expect(
        missaoSaberPedagogicalClassification('informach.missao-saber.pecas', key)?.difficulty,
      ).toEqual({ from: 'intermediate', to: 'intermediate' })
    }
  })
})

describe('integridade do conteúdo examinado pela curadoria', () => {
  test('o inventário completo não vira arquivo vazio ao superar o tamanho de um manifesto', () => {
    const value = { evidence: 'a'.repeat(2 * 1024 * 1024), reviewed: 896 }
    const formatted = formatMissaoSaberJson(value, 'revisao-pedagogica.json')
    expect(JSON.parse(formatted)).toEqual(value)
  })

  test('o hash ignora somente os metadados BNCC e de classificação acrescentados pela revisão', () => {
    const content = pilotContent()
    const record = content.record
    if (!record) throw new Error('Faixa de referência ausente.')
    expect(content.curricularReferences.length).toBeGreaterThan(0)
    expect(record.pedagogicalClassifications?.length).toBeGreaterThan(0)
    const originalHash = pedagogicalReviewContentHash(content)
    const { pedagogicalClassifications: _classifications, ...withoutClassification } = record
    expect(pedagogicalReviewContentHash({ ...content, curricularReferences: [] })).toBe(
      originalHash,
    )
    expect(pedagogicalReviewContentHash({ ...content, record: withoutClassification })).toBe(
      originalHash,
    )
    expect(
      pedagogicalReviewContentHash({
        ...content,
        curricularReferences: [],
        record: { ...record, pedagogicalClassifications: [] },
      }),
    ).toBe(originalHash)
  })

  test('mudanças de enunciado, resposta correta ou faixa exigem nova revisão', () => {
    const content = pilotContent()
    const originalHash = pedagogicalReviewContentHash(content)
    for (const change of ['prompt', 'solution', 'ageBand'] as const) {
      const edited = structuredClone(content)
      if (change === 'ageBand') {
        if (!edited.record) throw new Error('Faixa de referência ausente.')
        Object.assign(edited.record, { ageBand: 'construtor' })
      } else {
        const workspace = edited.variants[0]?.steps[0]?.workspace
        if (
          workspace?.kind !== 'interactive' ||
          workspace.interaction.kind !== 'ordering' ||
          workspace.interaction.solution.mode !== 'exact'
        )
          throw new Error('Ordenação do piloto ausente.')
        const interaction = workspace.interaction
        if (change === 'prompt')
          Object.assign(interaction, { prompt: 'Organize os cartões para uma nova situação.' })
        else
          Object.assign(interaction.solution, {
            order: [...workspace.interaction.solution.order].reverse(),
          })
      }
      expect(pedagogicalReviewContentHash(edited)).not.toBe(originalHash)
    }
  })
})
