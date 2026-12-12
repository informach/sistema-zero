import { describe, expect, test } from 'bun:test'
import {
  BAND_TRACK_MAX_ITEMS,
  BAND_TRACK_PRIVACY_FLOOR,
  BandTrackCreateSchema,
  BandTrackPatchSchema,
  BandTrackStartStatsSchema,
  bandTrackAudienceIssue,
  bandTrackChallengeIssue,
  bandTrackChestPrize,
  bandTrackCourseAudience,
  bandTrackLibraryProgress,
  bandTrackStartStats,
  bandTrackUnitDefaultTitle,
  bandTrackUnitLine,
  LearnerTrackViewSchema,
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

describe('a biblioteca inteira como etapa (Marco B)', () => {
  const LIB = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d'
  test('a trilha aceita a etapa biblioteca, sem repetir a mesma biblioteca', () => {
    const items = [
      { kind: 'course', id: ID, challenge: false },
      { kind: 'library', id: LIB, challenge: false },
    ]
    expect(BandTrackCreateSchema.safeParse({ ...base, items }).success).toBe(true)
    expect(BandTrackCreateSchema.safeParse({ ...base, items: [...items, items[1]] }).success).toBe(
      false,
    )
    // O mesmo id como atividade e como biblioteca são etapas diferentes.
    expect(
      BandTrackCreateSchema.safeParse({
        ...base,
        items: [...items, { kind: 'activity', id: LIB, challenge: false }],
      }).success,
    ).toBe(true)
  })

  test('"12 atividades · 3 feitas"', () => {
    expect(bandTrackLibraryProgress(3, 12)).toBe('12 atividades · 3 feitas')
    expect(bandTrackLibraryProgress(0, 12)).toBe('12 atividades')
    expect(bandTrackLibraryProgress(1, 1)).toBe('1 atividade · 1 feita')
  })

  test('o contrato da trilha de quem aprende aceita a etapa biblioteca e o item sem o campo', () => {
    const item = {
      kind: 'library',
      id: LIB,
      slug: null,
      title: 'Regras de jogo',
      subtitle: null,
      coverImageUrl: null,
      ageBand: 'construtor',
      done: false,
      lessons: null,
      activity: null,
      library: {
        libraryId: LIB,
        activities: [{ id: ID, title: 'Contar moedas', revisionId: ID, done: true }],
        done: 1,
        total: 1,
      },
    }
    const track = {
      id: ID,
      name: 'Criação de Jogos · Construtor',
      objective: 'Fazer jogos com placar.',
      areaSlug: 'criacao-de-jogos',
      ageBand: 'construtor',
      goals: [],
      items: [item, { ...item, kind: 'course', library: undefined }],
      done: 0,
      total: 2,
    }
    const parsed = LearnerTrackViewSchema.safeParse(track)
    expect(parsed.success).toBe(true)
    expect(
      LearnerTrackViewSchema.safeParse({
        ...track,
        items: [{ ...item, library: { ...item.library, extra: 1 } }],
      }).success,
    ).toBe(false)
  })
})

describe('as unidades da trilha e o baú da unidade (Marco B, B4 e B5)', () => {
  const U1 = '7a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c51'
  const U2 = '7a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c52'
  test('o padrão cresce com a faixa; a equipe troca dentro do teto', () => {
    expect(bandTrackChestPrize('faisca', null)).toEqual({ xp: 40, coins: 25 })
    expect(bandTrackChestPrize('realizador', undefined)).toEqual({ xp: 100, coins: 55 })
    expect(bandTrackChestPrize(null, null)).toEqual({ xp: 50, coins: 30 })
    expect(bandTrackChestPrize('construtor', { xp: 120, coins: 0 })).toEqual({ xp: 120, coins: 0 })
  })

  test('unidades com título, sem repetir; o item só aponta para unidade da trilha', () => {
    const units = [
      { id: U1, title: 'Primeiros passos', chest: null },
      { id: U2, title: 'Regras e placar', chest: { xp: 80, coins: 40 } },
    ]
    const items = [
      { kind: 'course', id: ID, challenge: false, unit: U1 },
      { kind: 'activity', id: ID, challenge: false, unit: U2 },
    ]
    expect(BandTrackCreateSchema.safeParse({ ...base, units, items }).success).toBe(true)
    // Sem unidades, a trilha de antes continua valendo (a "Unidade 1" implícita).
    expect(
      BandTrackCreateSchema.parse({
        ...base,
        items: [{ kind: 'course', id: ID, challenge: false }],
      }).units,
    ).toBeUndefined()
    expect(
      BandTrackCreateSchema.safeParse({ ...base, units: [units[0], units[0]], items: [] }).success,
    ).toBe(false)
    expect(BandTrackCreateSchema.safeParse({ ...base, units: [units[0]], items }).success).toBe(
      false,
    )
    expect(
      BandTrackCreateSchema.safeParse({ ...base, units: [{ ...units[0], title: 'x' }] }).success,
    ).toBe(false)
    expect(
      BandTrackPatchSchema.safeParse({
        version: 1,
        units: [{ ...units[1], chest: { xp: 501, coins: 1 } }],
      }).success,
    ).toBe(false)
    expect(bandTrackUnitDefaultTitle(0)).toBe('Unidade 1')
    expect(bandTrackUnitLine(1, 4)).toBe('Unidade 2 de 4')
  })
})

describe('o resumo e a animação da unidade (Marco B, B6)', () => {
  const U = '7a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c53'
  const sha = 'a'.repeat(64)
  const animation = {
    format: 'edi-animation',
    version: 1,
    url: 'https://media.example.com/admin/module-animation/x/animation.edi-animation.json',
    title: 'Nave',
    sha256: sha,
    bytes: 1000,
    poster: {
      url: 'https://media.example.com/admin/module-animation/x/poster.png',
      width: 320,
      height: 240,
      sha256: sha,
    },
  }
  const unit = { id: U, title: 'Primeiros passos', chest: null }
  test('opcionais; a animação é a mesma do módulo do curso', () => {
    expect(BandTrackCreateSchema.safeParse({ ...base, units: [unit] }).success).toBe(true)
    expect(
      BandTrackCreateSchema.safeParse({
        ...base,
        units: [{ ...unit, summary: 'Mover o herói e contar pontos.', animation }],
      }).success,
    ).toBe(true)
    expect(
      BandTrackCreateSchema.safeParse({ ...base, units: [{ ...unit, summary: 'x'.repeat(201) }] })
        .success,
    ).toBe(false)
    expect(
      BandTrackCreateSchema.safeParse({
        ...base,
        units: [{ ...unit, animation: { ...animation, url: 'javascript:alert(1)' } }],
      }).success,
    ).toBe(false)
  })
})
