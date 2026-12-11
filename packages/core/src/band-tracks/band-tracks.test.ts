import { describe, expect, test } from 'bun:test'
import {
  BAND_TRACK_MAX_ITEMS,
  BAND_TRACK_PRIVACY_FLOOR,
  BandTrackCreateSchema,
  BandTrackPatchSchema,
  BandTrackStartStatsSchema,
  bandTrackAudienceIssue,
  bandTrackChallengeIssue,
  bandTrackCourseAudience,
  bandTrackStartStats,
  learnerTrackSections,
} from './index'

const ID = '8f14e45f-ceea-467a-9575-1b2c3d4e5f60'
const base = {
  name: 'Criação de Jogos · Construtor',
  objective: 'Fazer jogos com placar, vidas e repetição.',
  audience: 'kids',
  areaSlug: 'criacao-de-jogos',
  ageBand: 'construtor',
}

describe('contratos das trilhas por faixa', () => {
  test('o público combina com a faixa; desafio só com faixa anterior', () => {
    expect(bandTrackAudienceIssue('kids', 'realizador')).toBeNull()
    expect(BandTrackCreateSchema.safeParse({ ...base, ageBand: 'realizador' }).success).toBe(true)
    expect(bandTrackAudienceIssue('adult', 'construtor')).not.toBeNull()
    expect(bandTrackAudienceIssue('adult', 'realizador')).toBeNull()
    expect(bandTrackAudienceIssue('kids', null)).toBeNull()
    const desafio = [{ challenge: true }]
    expect(bandTrackChallengeIssue('faisca', desafio)).not.toBeNull()
    expect(bandTrackChallengeIssue(null, desafio)).not.toBeNull()
    expect(bandTrackChallengeIssue('explorador', desafio)).toBeNull()
    expect(bandTrackChallengeIssue('faisca', [{ challenge: false }])).toBeNull()
  })

  test('criar: padrões, itens sem repetir, teto e regras no próprio contrato', () => {
    expect(BandTrackCreateSchema.parse(base)).toMatchObject({
      nextTrackId: null,
      goals: [],
      items: [],
    })
    const item = { kind: 'course', id: ID, challenge: false }
    for (const torto of [
      { ...base, items: [item, item] },
      { ...base, items: Array.from({ length: BAND_TRACK_MAX_ITEMS + 1 }, () => item) },
      { ...base, audience: 'adult', ageBand: 'inventor' },
      { ...base, ageBand: 'faisca', items: [{ ...item, challenge: true }] },
      { ...base, goals: ['ab'] },
      { ...base, extra: true },
    ])
      expect(BandTrackCreateSchema.safeParse(torto).success).toBe(false)
    expect(BandTrackPatchSchema.safeParse({ name: 'Sem versão' }).success).toBe(false)
    expect(BandTrackPatchSchema.safeParse({ version: 1, status: 'published' }).success).toBe(true)
  })
})

describe('onde cada trilha aparece', () => {
  const tracks = [
    { id: 'livre', ageBand: null, nextTrackId: null },
    { id: 'faisca', ageBand: 'faisca', nextTrackId: 'explorador' },
    { id: 'explorador', ageBand: 'explorador', nextTrackId: 'construtor' },
    { id: 'explorador-2', ageBand: 'explorador', nextTrackId: 'construtor' },
    { id: 'construtor', ageBand: 'construtor', nextTrackId: null },
  ] as const

  test('oficial, livre, para relembrar e o desafio; as faixas à frente não aparecem', () => {
    expect(learnerTrackSections('explorador', tracks)).toEqual({
      official: ['explorador', 'explorador-2'],
      free: ['livre'],
      review: ['faisca'],
      challengeFrom: ['construtor'],
    })
    expect(learnerTrackSections('construtor', tracks)).toEqual({
      official: ['construtor'],
      free: ['livre'],
      review: ['explorador', 'explorador-2', 'faisca'],
      challengeFrom: [],
    })
  })

  test('sem faixa: só as livres', () => {
    expect(learnerTrackSections(null, tracks)).toEqual({
      official: [],
      free: ['livre'],
      review: [],
      challengeFrom: [],
    })
  })
})

describe('quem já começou a trilha (lote FE)', () => {
  const A = '8f14e45f-ceea-467a-9575-1b2c3d4e5f61'
  const B = '8f14e45f-ceea-467a-9575-1b2c3d4e5f62'

  test('abaixo de 10 o número some; um curso escondido leva o total e "seguiram" junto', () => {
    // 12 começaram; 3 fizeram os dois cursos: o curso B tem 3 (abaixo do piso).
    expect(
      bandTrackStartStats(ID, {
        started: 12,
        continued: 3,
        courses: [
          { courseId: A, started: 12 },
          { courseId: B, started: 3 },
        ],
      }),
    ).toEqual({ trackId: ID, started: null, continued: null })
    // 22 começaram e 13 fizeram B: 22 - 13 revela o grupo de nove que não fez B (o complemento).
    expect(
      bandTrackStartStats(ID, {
        started: 22,
        continued: 13,
        courses: [
          { courseId: A, started: 22 },
          { courseId: B, started: 13 },
        ],
      }),
    ).toMatchObject({ started: null, continued: null })
    // Com mais 10 só no A, os complementos passam do piso e os números aparecem.
    expect(
      bandTrackStartStats(ID, {
        started: 32,
        continued: 13,
        courses: [
          { courseId: A, started: 32 },
          { courseId: B, started: 13 },
        ],
      }),
    ).toEqual({ trackId: ID, started: 32, continued: 13 })
    // Revisão do FE: os números de cada curso não saem (A + B − total revelaria quem fez os dois).
    const stats = bandTrackStartStats(ID, {
      started: 30,
      continued: 5,
      courses: [
        { courseId: A, started: 20 },
        { courseId: B, started: 15 },
      ],
    })
    expect(Object.keys(stats).sort()).toEqual(['continued', 'started', 'trackId'])
    expect(stats.continued).toBeNull()
  })

  test('trilha sem curso (só atividades) não mostra número', () => {
    expect(bandTrackStartStats(ID, { started: 0, continued: 0, courses: [] })).toEqual({
      trackId: ID,
      started: null,
      continued: null,
    })
    expect(BAND_TRACK_PRIVACY_FLOOR).toBe(10)
  })

  test('o contrato é estrito', () => {
    const stats = { trackId: ID, started: 14, continued: null }
    expect(BandTrackStartStatsSchema.safeParse(stats).success).toBe(true)
    expect(BandTrackStartStatsSchema.safeParse({ ...stats, courses: [] }).success).toBe(false)
    expect(BandTrackStartStatsSchema.safeParse({ ...stats, segredo: 1 }).success).toBe(false)
    expect(BandTrackStartStatsSchema.safeParse({ ...stats, started: 3.5 }).success).toBe(false)
  })

  test('o curso para pais é da trilha dos adultos', () => {
    expect(bandTrackCourseAudience({ audience: 'kids', learner: 'parents' })).toBe('adult')
    expect(bandTrackCourseAudience({ audience: 'kids', learner: 'child' })).toBe('kids')
    expect(bandTrackCourseAudience({ audience: 'adult' })).toBe('adult')
  })
})
