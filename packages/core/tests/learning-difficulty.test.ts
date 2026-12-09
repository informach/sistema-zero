import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import {
  ActivityDraftContentSchema,
  ActivityPublicationContentSchema,
  toLearnerActivityContent,
} from '../src/activity-library'
import {
  exportActivityManifestContent,
  materializeActivityManifestContent,
} from '../src/activity-manifests'
import { type CourseBandMarkings, CourseBandMarkingsSchema } from '../src/band-authoring'
import {
  coursePedagogicalClassifications,
  LearnerPedagogicalClassificationsSchema,
  LearningDifficultyRangeSchema,
  learningDifficultyLabel,
  type PedagogicalClassification,
  PedagogicalClassificationSchema,
  PedagogicalClassificationsSchema,
  preserveCoursePedagogicalClassifications,
  reviewedClassificationsForBand,
  toLearnerPedagogicalClassifications,
  withoutCoursePedagogicalClassifications,
} from '../src/learning-difficulty'
import { interactiveFixture } from './support/activity-interactive-fixture'

const classification = (
  patch: Partial<PedagogicalClassification> = {},
): PedagogicalClassification => ({
  ageBand: 'explorador',
  topic: 'Sequência de ações',
  difficulty: { from: 'basic', to: 'basic' },
  status: 'proposed',
  rationale: 'Uma relação explícita entre a posição e o resultado.',
  objective: 'Organizar ações que dependem das anteriores.',
  prerequisites: ['Reconhecer as ações nos cartões.'],
  supports: ['Ouvir a leitura dos cartões.'],
  rubricVersion: 1,
  ...patch,
})

const record = (entries: readonly PedagogicalClassification[]) => ({
  levels: { from: 2, to: 3 },
  suggestedAges: { from: 7, to: 8 },
  primaryArea: 'pc-algoritmos-sequencia',
  secondaryAreas: [],
  ageBand: 'explorador',
  pedagogicalClassifications: entries,
})

describe('dificuldade relativa à faixa e ao tema', () => {
  test('exige a faixa e aceita um intervalo ordenado, sem inferir ano ou idade', () => {
    expect(PedagogicalClassificationSchema.safeParse(classification()).success).toBe(true)
    expect(LearningDifficultyRangeSchema.safeParse({ from: 'basic', to: 'advanced' }).success).toBe(
      true,
    )
    expect(LearningDifficultyRangeSchema.safeParse({ from: 'advanced', to: 'basic' }).success).toBe(
      false,
    )
    expect(LearningDifficultyRangeSchema.safeParse({ from: 2, to: 3 }).success).toBe(false)
    const { ageBand: _band, ...missingBand } = classification()
    expect(PedagogicalClassificationSchema.safeParse(missingBand).success).toBe(false)
    expect(
      PedagogicalClassificationSchema.safeParse(classification({ rubricVersion: 2 as 1 })).success,
    ).toBe(false)
    expect(learningDifficultyLabel({ from: 'basic', to: 'advanced' })).toBe('Básico a avançado')
  })

  test('o mesmo tema admite dificuldades diferentes por faixa, mas não duplicatas na mesma', () => {
    const one = classification()
    const anotherBand = classification({
      ageBand: 'construtor',
      difficulty: { from: 'intermediate', to: 'intermediate' },
    })
    expect(PedagogicalClassificationsSchema.safeParse([one, anotherBand]).success).toBe(true)
    expect(
      PedagogicalClassificationsSchema.safeParse([one, { ...one, topic: 'SEQUÊNCIA DE AÇÕES' }])
        .success,
    ).toBe(false)
    expect(PedagogicalClassificationsSchema.parse([])).toEqual([])
  })

  test('a régua não retira apoios de uma atividade avançada', () => {
    const advanced = classification({ difficulty: { from: 'advanced', to: 'advanced' } })
    expect(PedagogicalClassificationSchema.parse(advanced).supports).toEqual(advanced.supports)
  })

  test('a projeção só mostra revisão editorial da faixa explícita, sem equivalência automática', () => {
    const proposed = classification()
    const reviewed = classification({ topic: 'Caminhos', status: 'reviewed' })
    const otherBand = classification({ ageBand: 'construtor', status: 'reviewed' })
    const entries = [proposed, reviewed, otherBand]
    expect(reviewedClassificationsForBand(entries, 'explorador')).toEqual([reviewed])
    expect(reviewedClassificationsForBand(entries, null)).toEqual([])
    expect(toLearnerPedagogicalClassifications(entries, 'explorador')).toEqual([
      {
        ageBand: reviewed.ageBand,
        topic: reviewed.topic,
        difficulty: reviewed.difficulty,
        status: 'reviewed',
        objective: reviewed.objective,
        prerequisites: reviewed.prerequisites,
        supports: reviewed.supports,
        rubricVersion: 1,
      },
    ])
    expect(LearnerPedagogicalClassificationsSchema.safeParse([proposed]).success).toBe(false)
    expect(LearnerPedagogicalClassificationsSchema.safeParse([reviewed]).success).toBe(false)
  })

  test('atividade legada mantém seus bytes e não recebe classificação básica por default', () => {
    const legacy = interactiveFixture()
    const before = JSON.stringify(legacy)
    expect(JSON.stringify(ActivityDraftContentSchema.parse(legacy))).toBe(before)
    const learner = toLearnerActivityContent(legacy, legacy.variants[0]!.id)
    expect(learner).not.toHaveProperty('pedagogicalClassifications')
  })

  test('manifesto conserva proposta; player não recebe proposta nem justificativa privada', () => {
    const source = interactiveFixture()
    const entries = [
      classification(),
      classification({ topic: 'Outra relação', status: 'reviewed' }),
    ]
    const draft = { ...source, record: record(entries) }
    const portable = exportActivityManifestContent(draft, ({ kind, id }) => `${kind}-${id}`)
    const restored = materializeActivityManifestContent(portable, () => randomUUID())
    expect(restored.record?.pedagogicalClassifications).toEqual(entries)
    const published = ActivityPublicationContentSchema.parse(restored)
    const learner = toLearnerActivityContent(published, published.variants[0]!.id)
    expect(learner?.pedagogicalClassifications?.map((entry) => entry.topic)).toEqual([
      'Outra relação',
    ])
    expect(learner?.ageBand).toBe('explorador')
    expect(JSON.stringify(learner)).not.toContain(entries[0]!.rationale)
    expect(JSON.stringify(learner)).not.toContain('"status":"proposed"')
  })

  test('curso antigo continua válido sem adicionar campo; metadata desconhecido não vira básico', () => {
    const legacy: CourseBandMarkings = {
      ageBand: 'explorador',
      allAges: false,
      primaryArea: null,
      supportCourseId: null,
      bnccCodes: [],
      socioSkills: [],
    }
    expect(CourseBandMarkingsSchema.parse(legacy)).toEqual(legacy)
    expect(coursePedagogicalClassifications({ level: 'iniciante' })).toEqual([])
    expect(
      coursePedagogicalClassifications({ pedagogicalClassifications: [{ difficulty: 'basic' }] }),
    ).toEqual([])
    expect(
      coursePedagogicalClassifications({ pedagogicalClassifications: [classification()] }),
    ).toEqual([classification()])
  })

  test('edição geral preserva a marcação atual e chaves futuras; clone não herda revisão de faixa', () => {
    const future = { version: 2, entries: ['não reinterpretar'] }
    const current = { pedagogicalClassifications: future, liveCohortEligible: true }
    const oldForm = { salesPageUrl: 'https://example.test/curso', pedagogicalClassifications: [] }
    expect(preserveCoursePedagogicalClassifications(oldForm, current)).toEqual({
      salesPageUrl: 'https://example.test/curso',
      pedagogicalClassifications: future,
    })
    expect(preserveCoursePedagogicalClassifications(oldForm, null)).toEqual({
      salesPageUrl: 'https://example.test/curso',
    })
    expect(withoutCoursePedagogicalClassifications(current)).toEqual({ liveCohortEligible: true })
    expect(
      withoutCoursePedagogicalClassifications({ pedagogicalClassifications: [classification()] }),
    ).toBeNull()
  })
})
