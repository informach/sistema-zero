import { describe, expect, test } from 'bun:test'
import { randomUUID } from 'node:crypto'
import { toActivityMediationGuide } from '../src/activity-guidance'
import {
  ACTIVITY_AREAS,
  ActivityDraftContentSchema,
  ActivityPublicationContentSchema,
  ActivityRecordSchema,
  activityLevelsLabel,
  activityLevelsReference,
  activitySuggestedAgesLabel,
  diagnoseActivityDraft,
  toLearnerActivityContent,
} from '../src/activity-library'
import { first, fixture } from './support/activity-library-fixture'

const record = {
  levels: { from: 0, to: 1 },
  suggestedAges: { from: 5, to: 7 },
  primaryArea: 'pc-padroes-classificacao',
  secondaryAreas: ['ma-padroes-igualdade'],
} as const
const withRecord = (value: unknown) => ({ ...fixture(), record: value })
const ref = { libraryId: randomUUID(), activityId: randomUUID(), revisionId: randomUUID() }

describe('ficha da atividade', () => {
  test('stays optional: revisions published before the record keep parsing', () => {
    const content = fixture()
    expect(content.record).toBeUndefined()
    expect(toLearnerActivityContent(content, first(content.variants).id)?.levels).toBeNull()
    expect(toActivityMediationGuide(content, ref)?.record).toBeNull()
  })

  test('accepts a level range tied to BNCC and a suggested age range', () => {
    expect(ActivityPublicationContentSchema.safeParse(withRecord(record)).success).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse(
        withRecord({
          ...record,
          levels: { from: 10, to: 12 },
          suggestedAges: { from: 14, to: 17 },
        }),
      ).success,
    ).toBe(true)
    expect(
      ActivityPublicationContentSchema.safeParse(withRecord({ ...record, suggestedAges: null }))
        .success,
    ).toBe(true)
  })

  test('refuses inverted ranges, levels outside 0–12 and repeated areas', () => {
    const refused = (value: unknown) => ActivityRecordSchema.safeParse(value).success === false
    expect(refused({ ...record, levels: { from: 2, to: 1 } })).toBe(true)
    expect(refused({ ...record, levels: { from: -1, to: 0 } })).toBe(true)
    expect(refused({ ...record, levels: { from: 0, to: 13 } })).toBe(true)
    expect(refused({ ...record, suggestedAges: { from: 8, to: 6 } })).toBe(true)
    expect(refused({ ...record, secondaryAreas: ['pc-padroes-classificacao'] })).toBe(true)
    expect(refused({ ...record, secondaryAreas: ['ma-medidas', 'ma-medidas'] })).toBe(true)
    expect(
      refused({ ...record, secondaryAreas: ['ma-medidas', 'ma-tempo-dinheiro', 'pc-repeticao'] }),
    ).toBe(true)
    expect(refused({ ...record, primaryArea: 'inventada' })).toBe(true)
  })

  test('area ids are unique (published revisions keep them forever)', () => {
    const ids = ACTIVITY_AREAS.map((area) => area.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('labels say the level to everyone and the BNCC reference only to adults', () => {
    expect(activityLevelsLabel({ from: 2, to: 2 })).toBe('Nível 2')
    expect(activityLevelsLabel({ from: 0, to: 1 })).toBe('Níveis 0 a 1')
    expect(activityLevelsReference({ from: 2, to: 2 })).toBe('2º ano')
    expect(activityLevelsReference({ from: 0, to: 1 })).toBe('Educação Infantil a 1º ano')
    expect(activitySuggestedAgesLabel({ from: 7, to: 7 })).toBe('7 anos')
  })

  test('the learner gets only the level number, never the age or the areas', () => {
    const content = ActivityPublicationContentSchema.parse(withRecord(record))
    const learner = toLearnerActivityContent(content, first(content.variants).id)
    expect(learner?.levels).toEqual({ from: 0, to: 1 })
    const json = JSON.stringify(learner)
    expect(json).not.toContain('suggestedAges')
    expect(json).not.toContain('pc-padroes-classificacao')
  })

  test('the mediation guide shows the BNCC reference, the age as suggestion and the areas', () => {
    const content = ActivityPublicationContentSchema.parse({
      ...withRecord(record),
      curricularReferences: [
        { framework: 'BNCC', code: 'EI03CO01', sourceDocument: 'bncc', practice: 'playing' },
        { framework: 'BNCC', code: 'EF01MA10', sourceDocument: 'bncc' },
      ],
    })
    const guide = toActivityMediationGuide(content, ref)
    expect(guide?.record).toEqual({
      levels: {
        from: 0,
        to: 1,
        label: 'Níveis 0 a 1',
        bnccReference: 'Educação Infantil a 1º ano',
      },
      suggestedAges: { from: 5, to: 7, label: '5 a 7 anos' },
      areas: [
        {
          id: 'pc-padroes-classificacao',
          label: 'Padrões e classificação',
          subject: 'computational_thinking',
          subjectLabel: 'Pensamento Computacional',
          primary: true,
        },
        {
          id: 'ma-padroes-igualdade',
          label: 'Padrões, sequências e igualdade',
          subject: 'mathematics',
          subjectLabel: 'Matemática',
          primary: false,
        },
      ],
    })
    expect(guide?.curricularReferences.map((item) => item.practice)).toEqual(['playing', null])
  })

  test('a draft may lack the primary area; the preview names it', () => {
    const content = fixture()
    const draft = ActivityDraftContentSchema.parse({
      ...content,
      record: { ...record, primaryArea: null },
    })
    const diagnosis = diagnoseActivityDraft(draft, { curriculumFramework: null })
    expect(diagnosis.content).toBeNull()
    expect(diagnosis.issues).toEqual([
      expect.objectContaining({ code: 'SCHEMA_INVALID', path: ['record', 'primaryArea'] }),
    ])
    const complete = diagnoseActivityDraft(
      ActivityDraftContentSchema.parse({ ...content, record }),
      { curriculumFramework: null },
    )
    expect(complete.issues).toEqual([])
    expect(complete.content?.record?.primaryArea).toBe('pc-padroes-classificacao')
  })

  test('trilhas por faixa: faixa, área da trilha e competências, opcionais e conferidas', () => {
    expect(ActivityRecordSchema.parse(record)).toEqual(record)
    const marcada = {
      ...record,
      ageBand: 'construtor',
      learningArea: 'matematica',
      socioSkills: ['persistir-diante-do-erro'],
    }
    expect<unknown>(ActivityRecordSchema.parse(marcada)).toEqual(marcada)
    for (const torta of [
      { ...record, ageBand: 'adulto' },
      { ...record, learningArea: 'Matemática' },
      { ...record, socioSkills: ['persistir-diante-do-erro', 'persistir-diante-do-erro'] },
      { ...record, socioSkills: ['nao-existe'] },
    ])
      expect(ActivityRecordSchema.safeParse(torta).success).toBe(false)
  })
})
